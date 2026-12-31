import 'reflect-metadata';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { CreateSupplierDto } from './create-supplier.dto';
import { UpdateSupplierDto } from './update-supplier.dto';

describe('Validación de datos comerciales del proveedor', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  it.each([CreateSupplierDto, UpdateSupplierDto])(
    'rechaza nombres compuestos solo por espacios en %s',
    async (metatype) => {
      await expect(
        pipe.transform({ name: '   ' }, { type: 'body', metatype }),
      ).rejects.toBeInstanceOf(BadRequestException);
    },
  );

  it.each([CreateSupplierDto, UpdateSupplierDto])(
    'permite limpiar el correo opcional y normaliza el nombre en %s',
    async (metatype) => {
      const result = await pipe.transform(
        { name: ' Proveedor ', email: '  ' },
        { type: 'body', metatype },
      );
      expect(result).toMatchObject({ name: 'Proveedor', email: '' });
    },
  );

  it('sigue rechazando correos no vacíos inválidos', async () => {
    await expect(
      pipe.transform(
        { name: 'Proveedor', email: 'no-es-email' },
        { type: 'body', metatype: CreateSupplierDto },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza un nombre nulo al editar sin obligar a enviarlo', async () => {
    await expect(
      pipe.transform({ name: null }, { type: 'body', metatype: UpdateSupplierDto }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      pipe.transform({ phone: '123' }, { type: 'body', metatype: UpdateSupplierDto }),
    ).resolves.toMatchObject({ phone: '123' });
    await expect(
      pipe.transform({ email: null }, { type: 'body', metatype: UpdateSupplierDto }),
    ).resolves.toMatchObject({ email: null });
  });
});
