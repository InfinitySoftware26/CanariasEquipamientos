import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { DataSource, EntityManager, In, Repository } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { Product } from "../../products/entities/product.entity";
import { ProductStatus } from "../../../common/enums/product-status.enum";
import { SaleProduct } from "../../sales/entities/sale-product.entity";
import { Supplier } from "../../suppliers/entities/supplier.entity";
import { StockBalance } from "../entities/stock-balance.entity";
import { StockMovement } from "../entities/stock-movement.entity";
import { StockRequirement } from "../entities/stock-requirement.entity";
import {
  PurchaseOrder,
  PurchaseOrderStatus,
} from "../entities/purchase-order.entity";
import { PurchaseOrderItem } from "../entities/purchase-order-item.entity";
import { StockMovementType } from "../enums/stock-movement-type.enum";
import { StockRequirementStatus } from "../enums/stock-requirement-status.enum";
import { CreateStockMovementDto } from "../dto/create-stock-movement.dto";
import { CreatePurchaseOrderDto } from "../dto/create-purchase-order.dto";

const SALE_DELIVERY = "sale_delivery";
const PURCHASE_RECEIPT = "purchase_receipt";
const MANUAL_MOVEMENT = "manual";
const RECOVERED_PRODUCT = "recovered_product";

@Injectable()
export class StockService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
    @InjectRepository(StockBalance)
    private readonly balances: Repository<StockBalance>,
    @InjectRepository(StockMovement)
    private readonly movements: Repository<StockMovement>,
    @InjectRepository(StockRequirement)
    private readonly requirements: Repository<StockRequirement>,
    @InjectRepository(PurchaseOrder)
    private readonly purchaseOrders: Repository<PurchaseOrder>,
  ) {}

  async findBalances(societyId: string) {
    const products = await this.products.find({
      where: { societyId },
      order: { name: "ASC" },
    });
    const balances = await this.balances.find({ where: { societyId } });
    const quantityByProduct = new Map(
      balances.map((balance) => [balance.productId, balance.quantity]),
    );

    return products.map((product) => ({
      productId: product.productId,
      name: product.name,
      brand: product.brand,
      model: product.model,
      status: product.status,
      isReturned: product.isReturned,
      quantity: quantityByProduct.get(product.productId) ?? 0,
    }));
  }

  findMovements(societyId: string): Promise<StockMovement[]> {
    return this.movements.find({
      where: { societyId },
      relations: { product: true },
      order: { createdAt: "DESC" },
      take: 200,
    });
  }

  async findRequirements(societyId: string) {
    const rows = await this.requirements.find({
      where: {
        societyId,
        status: In([
          StockRequirementStatus.PENDING,
          StockRequirementStatus.ORDERED,
          StockRequirementStatus.READY,
        ]),
      },
      relations: { product: true },
      order: { createdAt: "ASC" },
    });

    return rows.map((row) => ({
      ...row,
      quantityToOrder: Math.max(
        row.requestedQuantity - row.reservedQuantity - row.orderedQuantity,
        0,
      ),
    }));
  }

  findPurchaseOrders(societyId: string): Promise<PurchaseOrder[]> {
    return this.purchaseOrders.find({
      where: { societyId },
      relations: { supplier: true, items: { product: true } },
      order: { createdAt: "DESC" },
    });
  }

  async ensureRequirementsForSale(
    saleId: string,
    societyId: string,
    saleProducts: Pick<SaleProduct, "saleProductId" | "productId" | "quantity">[],
  ): Promise<void> {
    if (saleProducts.length === 0) {
      throw new BadRequestException(
        "La venta aprobada no tiene productos para abastecer",
      );
    }

    await this.dataSource.transaction(async (manager) => {
      const requirementRepo = manager.getRepository(StockRequirement);
      const balanceRepo = manager.getRepository(StockBalance);
      const productRepo = manager.getRepository(Product);

      for (const saleProduct of saleProducts) {
        const product = await productRepo.findOne({
          where: { productId: saleProduct.productId, societyId },
        });
        if (!product) {
          throw new NotFoundException(
            `Producto ${saleProduct.productId} no pertenece a la sociedad activa`,
          );
        }

        const existing = await requirementRepo.findOne({
          where: { saleProductId: saleProduct.saleProductId },
        });
        if (existing) {
          continue;
        }

        await balanceRepo
          .createQueryBuilder()
          .insert()
          .values({ productId: product.productId, societyId, quantity: 0 })
          .orIgnore()
          .execute();

        const balance = await balanceRepo.findOne({
          where: { productId: product.productId, societyId },
          lock: { mode: "pessimistic_write" },
        });
        if (!balance) {
          throw new Error("No se pudo inicializar el saldo de inventario");
        }

        const requirementAfterLock = await requirementRepo.findOne({
          where: { saleProductId: saleProduct.saleProductId },
        });
        if (requirementAfterLock) {
          continue;
        }

        const activeNeeds = await requirementRepo.find({
          where: {
            productId: product.productId,
            societyId,
            status: In([
              StockRequirementStatus.PENDING,
              StockRequirementStatus.ORDERED,
              StockRequirementStatus.READY,
            ]),
          },
        });
        const reserved = activeNeeds.reduce(
          (sum, need) => sum + need.reservedQuantity,
          0,
        );
        const availableToReserve = Math.max(balance.quantity - reserved, 0);
        const reservedQuantity = Math.min(
          saleProduct.quantity,
          availableToReserve,
        );
        const requirement = requirementRepo.create({
          saleId,
          saleProductId: saleProduct.saleProductId,
          productId: product.productId,
          societyId,
          requestedQuantity: saleProduct.quantity,
          reservedQuantity,
          orderedQuantity: 0,
          receivedQuantity: 0,
          status:
            reservedQuantity >= saleProduct.quantity
              ? StockRequirementStatus.READY
              : StockRequirementStatus.PENDING,
        });
        await requirementRepo.save(requirement);
      }
    });
  }

  async createPurchaseOrder(
    dto: CreatePurchaseOrderDto,
    societyId: string,
    staffId: string,
  ): Promise<PurchaseOrder> {
    return this.dataSource.transaction(async (manager) => {
      const supplier = await manager.getRepository(Supplier).findOne({
        where: { supplierId: dto.supplierId, societyId, active: true },
      });
      if (!supplier) {
        throw new NotFoundException(
          "El proveedor no existe, está inactivo o pertenece a otra sociedad",
        );
      }

      const productRepo = manager.getRepository(Product);
      const balanceRepo = manager.getRepository(StockBalance);
      const requirementRepo = manager.getRepository(StockRequirement);
      const orderRepo = manager.getRepository(PurchaseOrder);
      const itemRepo = manager.getRepository(PurchaseOrderItem);

      const allocationByRequirement = new Map<string, number>();
      for (const item of dto.items) {
        const product = await productRepo.findOne({
          where: {
            productId: item.productId,
            societyId,
            status: ProductStatus.ACTIVE,
          },
        });
        if (!product) {
          throw new NotFoundException(
            `Producto ${item.productId} no está activo en la sociedad`,
          );
        }

        await balanceRepo
          .createQueryBuilder()
          .insert()
          .values({ productId: product.productId, societyId, quantity: 0 })
          .orIgnore()
          .execute();
        const lockedBalance = await balanceRepo.findOne({
          where: { productId: product.productId, societyId },
          lock: { mode: "pessimistic_write" },
        });
        if (!lockedBalance) {
          throw new Error("No se pudo cargar el saldo de inventario");
        }

        if (!item.stockRequirementId) {
          continue;
        }

        const requirement = await requirementRepo.findOne({
          where: {
            stockRequirementId: item.stockRequirementId,
            productId: item.productId,
            societyId,
          },
          lock: { mode: "pessimistic_write" },
        });
        if (
          !requirement ||
          requirement.status === StockRequirementStatus.FULFILLED ||
          requirement.status === StockRequirementStatus.CANCELLED
        ) {
          throw new NotFoundException("La necesidad de abastecimiento no existe");
        }
        const available = Math.max(
          requirement.requestedQuantity -
            requirement.reservedQuantity -
            requirement.orderedQuantity -
            (allocationByRequirement.get(item.stockRequirementId) ?? 0),
          0,
        );
        if (item.quantity > available) {
          throw new BadRequestException(
            `La cantidad excede la necesidad pendiente (${available})`,
          );
        }
        allocationByRequirement.set(
          item.stockRequirementId,
          (allocationByRequirement.get(item.stockRequirementId) ?? 0) +
            item.quantity,
        );
      }

      const order = await orderRepo.save(
        orderRepo.create({
          societyId,
          supplierId: supplier.supplierId,
          createdBy: staffId,
          status: PurchaseOrderStatus.OPEN,
          notes: dto.notes ?? null,
        }),
      );

      for (const item of dto.items) {
        if (item.stockRequirementId) {
          const requirement = await requirementRepo.findOneOrFail({
            where: { stockRequirementId: item.stockRequirementId },
          });
          requirement.orderedQuantity += item.quantity;
          requirement.status = StockRequirementStatus.ORDERED;
          await requirementRepo.save(requirement);
        }
        await itemRepo.save(
          itemRepo.create({
            purchaseOrderId: order.purchaseOrderId,
            productId: item.productId,
            stockRequirementId: item.stockRequirementId ?? null,
            quantity: item.quantity,
          }),
        );
      }

      return order;
    });
  }

  async receivePurchaseOrder(
    id: string,
    societyId: string,
    staffId: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(PurchaseOrder);
      const order = await orderRepo.findOne({
        where: { purchaseOrderId: id, societyId },
        relations: { items: true },
        lock: { mode: "pessimistic_write" },
      });
      if (!order) {
        throw new NotFoundException("Pedido de compra no encontrado");
      }
      if (order.status !== PurchaseOrderStatus.OPEN) {
        throw new ConflictException("El pedido ya fue recibido o cancelado");
      }

      const balanceRepo = manager.getRepository(StockBalance);
      const movementRepo = manager.getRepository(StockMovement);
      const requirementRepo = manager.getRepository(StockRequirement);
      for (const item of order.items) {
        await balanceRepo
          .createQueryBuilder()
          .insert()
          .values({ productId: item.productId, societyId, quantity: 0 })
          .orIgnore()
          .execute();
        const balance = await balanceRepo.findOne({
          where: { productId: item.productId, societyId },
          lock: { mode: "pessimistic_write" },
        });
        if (!balance) {
          throw new Error("No se pudo cargar el saldo de inventario");
        }

        balance.quantity += item.quantity;
        await balanceRepo.save(balance);
        await movementRepo.save(
          movementRepo.create({
            productId: item.productId,
            societyId,
            staffId,
            type: StockMovementType.INCOME,
            quantity: item.quantity,
            sourceType: PURCHASE_RECEIPT,
            sourceId: item.purchaseOrderItemId,
            notes: `Recepción del pedido ${order.purchaseOrderId}`,
          }),
        );

        if (item.stockRequirementId) {
          const requirement = await requirementRepo.findOneOrFail({
            where: { stockRequirementId: item.stockRequirementId },
            lock: { mode: "pessimistic_write" },
          });
          requirement.orderedQuantity -= item.quantity;
          requirement.receivedQuantity += item.quantity;
          requirement.reservedQuantity += Math.min(
            item.quantity,
            Math.max(
              requirement.requestedQuantity - requirement.reservedQuantity,
              0,
            ),
          );
          requirement.status = this.getRequirementStatus(requirement);
          await requirementRepo.save(requirement);
        }
        await this.reserveAvailableStock(
          manager,
          item.productId,
          societyId,
          balance,
        );
      }

      order.status = PurchaseOrderStatus.RECEIVED;
      await orderRepo.save(order);
    });
  }

  async cancelPurchaseOrder(id: string, societyId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(PurchaseOrder);
      const order = await orderRepo.findOne({
        where: { purchaseOrderId: id, societyId },
        relations: { items: true },
        lock: { mode: "pessimistic_write" },
      });
      if (!order) {
        throw new NotFoundException("Pedido de compra no encontrado");
      }
      if (order.status !== PurchaseOrderStatus.OPEN) {
        throw new ConflictException("Solo se pueden cancelar pedidos abiertos");
      }
      const requirementRepo = manager.getRepository(StockRequirement);
      for (const item of order.items) {
        if (!item.stockRequirementId) {
          continue;
        }
        const requirement = await requirementRepo.findOneOrFail({
          where: { stockRequirementId: item.stockRequirementId },
          lock: { mode: "pessimistic_write" },
        });
        requirement.orderedQuantity -= item.quantity;
        requirement.status =
          requirement.reservedQuantity >= requirement.requestedQuantity
            ? StockRequirementStatus.READY
            : requirement.orderedQuantity > 0
              ? StockRequirementStatus.ORDERED
              : StockRequirementStatus.PENDING;
        await requirementRepo.save(requirement);
      }
      order.status = PurchaseOrderStatus.CANCELLED;
      await orderRepo.save(order);
    });
  }

  async createManualMovement(
    dto: CreateStockMovementDto,
    societyId: string,
    staffId: string,
    recovered = false,
  ): Promise<StockMovement> {
    return this.dataSource.transaction(async (manager) => {
      const product = await manager.getRepository(Product).findOne({
        where: { productId: dto.productId, societyId },
      });
      if (!product) {
        throw new NotFoundException("Producto no encontrado en la sociedad");
      }
      if (product.status !== ProductStatus.ACTIVE) {
        throw new BadRequestException(
          "No se permiten movimientos de stock para productos inactivos",
        );
      }
      if (
        recovered &&
        (product.isReturned !== true || dto.type !== StockMovementType.INCOME)
      ) {
        throw new BadRequestException(
          "El reingreso requiere un producto marcado como devuelto y un movimiento de ingreso",
        );
      }
      if (recovered && !dto.notes.trim()) {
        throw new BadRequestException("Debe registrar el estado del producto recuperado");
      }

      const balanceRepo = manager.getRepository(StockBalance);
      await balanceRepo
        .createQueryBuilder()
        .insert()
        .values({ productId: product.productId, societyId, quantity: 0 })
        .orIgnore()
        .execute();
      const balance = await balanceRepo.findOne({
        where: { productId: product.productId, societyId },
        lock: { mode: "pessimistic_write" },
      });
      if (!balance) {
        throw new Error("No se pudo cargar el saldo de inventario");
      }

      if (dto.type === StockMovementType.EXPENSE) {
        const requirements = await manager.getRepository(StockRequirement).find({
          where: {
            productId: product.productId,
            societyId,
            status: In([
              StockRequirementStatus.PENDING,
              StockRequirementStatus.ORDERED,
              StockRequirementStatus.READY,
            ]),
          },
        });
        const reserved = requirements.reduce(
          (sum, requirement) => sum + requirement.reservedQuantity,
          0,
        );
        if (balance.quantity - reserved < dto.quantity) {
          throw new BadRequestException(
            "El egreso supera el stock disponible no reservado",
          );
        }
        balance.quantity -= dto.quantity;
      } else {
        balance.quantity += dto.quantity;
      }

      await balanceRepo.save(balance);
      if (dto.type === StockMovementType.INCOME) {
        await this.reserveAvailableStock(
          manager,
          product.productId,
          societyId,
          balance,
        );
      }
      const movementRepo = manager.getRepository(StockMovement);
      return movementRepo.save(
        movementRepo.create({
          productId: product.productId,
          societyId,
          staffId,
          type: dto.type,
          quantity: dto.quantity,
          sourceType: recovered ? RECOVERED_PRODUCT : MANUAL_MOVEMENT,
          sourceId: null,
          notes: dto.notes.trim(),
        }),
      );
    });
  }

  private async reserveAvailableStock(
    manager: EntityManager,
    productId: string,
    societyId: string,
    balance: StockBalance,
  ): Promise<void> {
    const requirementRepo = manager.getRepository(StockRequirement);
    const activeNeeds = await requirementRepo.find({
      where: {
        productId,
        societyId,
        status: In([
          StockRequirementStatus.PENDING,
          StockRequirementStatus.ORDERED,
          StockRequirementStatus.READY,
        ]),
      },
      order: { createdAt: "ASC", stockRequirementId: "ASC" },
    });

    const lockedNeeds: StockRequirement[] = [];
    for (const need of activeNeeds) {
      const lockedNeed = await requirementRepo.findOne({
        where: { stockRequirementId: need.stockRequirementId },
        lock: { mode: "pessimistic_write" },
      });
      if (
        lockedNeed &&
        [
          StockRequirementStatus.PENDING,
          StockRequirementStatus.ORDERED,
          StockRequirementStatus.READY,
        ].includes(lockedNeed.status)
      ) {
        lockedNeeds.push(lockedNeed);
      }
    }

    let available = Math.max(
      balance.quantity -
        lockedNeeds.reduce((sum, need) => sum + need.reservedQuantity, 0),
      0,
    );
    for (const need of lockedNeeds) {
      if (available <= 0) break;
      const allocation = Math.min(
        available,
        Math.max(need.requestedQuantity - need.reservedQuantity, 0),
      );
      if (allocation <= 0) continue;
      need.reservedQuantity += allocation;
      need.status = this.getRequirementStatus(need);
      await requirementRepo.save(need);
      available -= allocation;
    }
  }

  private getRequirementStatus(
    requirement: StockRequirement,
  ): StockRequirementStatus {
    if (requirement.reservedQuantity >= requirement.requestedQuantity) {
      return StockRequirementStatus.READY;
    }
    return requirement.orderedQuantity > 0
      ? StockRequirementStatus.ORDERED
      : StockRequirementStatus.PENDING;
  }

  async consumeSaleDelivery(
    saleId: string,
    societyId: string,
    staffId: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const saleProducts = await manager.getRepository(SaleProduct).find({
        where: { saleId },
      });
      if (saleProducts.length === 0) {
        throw new BadRequestException("La venta no tiene productos para entregar");
      }

      const balanceRepo = manager.getRepository(StockBalance);
      const movementRepo = manager.getRepository(StockMovement);
      const requirementRepo = manager.getRepository(StockRequirement);
      for (const item of saleProducts) {
        const existingMovement = await movementRepo.findOne({
          where: {
            sourceType: SALE_DELIVERY,
            sourceId: item.saleProductId,
          },
        });
        if (existingMovement) {
          continue;
        }

        const balance = await balanceRepo.findOne({
          where: { productId: item.productId, societyId },
          lock: { mode: "pessimistic_write" },
        });
        if (!balance || balance.quantity < item.quantity) {
          throw new BadRequestException(
            `Stock insuficiente para entregar el producto ${item.productId}`,
          );
        }

        const requirement = await requirementRepo.findOne({
          where: {
            saleProductId: item.saleProductId,
            saleId,
            societyId,
          },
          lock: { mode: "pessimistic_write" },
        });
        if (!requirement || requirement.reservedQuantity < item.quantity) {
          throw new BadRequestException(
            `El producto ${item.productId} todavía no está abastecido para esta entrega`,
          );
        }

        balance.quantity -= item.quantity;
        await balanceRepo.save(balance);
        await movementRepo.save(
          movementRepo.create({
            productId: item.productId,
            societyId,
            staffId,
            type: StockMovementType.EXPENSE,
            quantity: item.quantity,
            sourceType: SALE_DELIVERY,
            sourceId: item.saleProductId,
            notes: `Entrega de la venta ${saleId}`,
          }),
        );
        requirement.status = StockRequirementStatus.FULFILLED;
        await requirementRepo.save(requirement);
      }
    });
  }
}
