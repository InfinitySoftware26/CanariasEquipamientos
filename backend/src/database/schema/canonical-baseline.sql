-- Canonical DDL derived from canarias_produccion.sql; migration-history DDL is excluded.
-- Owners and dump-session settings are omitted; UUID extension setup is explicit below.
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" SCHEMA extensions;

--
--





--
-- TOC entry 17 (class 2615 OID 18195)
-- Name: public; Type: SCHEMA; Schema: -; Owner: postgres
--




--
-- TOC entry 1258 (class 1247 OID 18497)
-- Name: DAILY_CLOSURES_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."DAILY_CLOSURES_status_enum" AS ENUM (
    'pending',
    'validated',
    'rejected'
);



--
-- TOC entry 1219 (class 1247 OID 18379)
-- Name: INSTALLMENTS_payment_frequency_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."INSTALLMENTS_payment_frequency_enum" AS ENUM (
    'weekly',
    'monthly',
    'daily',
    'biweekly'
);



--
-- TOC entry 1222 (class 1247 OID 18384)
-- Name: INSTALLMENTS_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."INSTALLMENTS_status_enum" AS ENUM (
    'pending',
    'paid',
    'overdue',
    'partial',
    'defaulted'
);



--
-- TOC entry 1201 (class 1247 OID 18308)
-- Name: PRODUCTS_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."PRODUCTS_status_enum" AS ENUM (
    'active',
    'inactive'
);



--
-- TOC entry 1243 (class 1247 OID 18450)
-- Name: ROUTE_SHEETS_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."ROUTE_SHEETS_status_enum" AS ENUM (
    'pending',
    'in_progress',
    'completed',
    'cancelled'
);



--
-- TOC entry 1249 (class 1247 OID 18471)
-- Name: ROUTE_SHEET_ITEMS_item_type_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."ROUTE_SHEET_ITEMS_item_type_enum" AS ENUM (
    'installment',
    'delivery'
);



--
-- TOC entry 1252 (class 1247 OID 18476)
-- Name: ROUTE_SHEET_ITEMS_result_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."ROUTE_SHEET_ITEMS_result_enum" AS ENUM (
    'pending',
    'completed',
    'failed',
    'rescheduled'
);



--
-- TOC entry 1207 (class 1247 OID 18339)
-- Name: SALES_payment_frequency_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."SALES_payment_frequency_enum" AS ENUM (
    'weekly',
    'monthly',
    'daily',
    'biweekly'
);



--
-- TOC entry 1210 (class 1247 OID 18344)
-- Name: SALES_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."SALES_status_enum" AS ENUM (
    'pending_admin_validation',
    'rejected_admin',
    'pending_environmental_visit',
    'environmental_rejected',
    'pending_delivery',
    'delivered',
    'closed'
);



--
-- TOC entry 1234 (class 1247 OID 18424)
-- Name: SALE_VALIDATIONS_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."SALE_VALIDATIONS_status_enum" AS ENUM (
    'pending',
    'approved',
    'rejected'
);



--
-- TOC entry 1231 (class 1247 OID 18417)
-- Name: SALE_VALIDATIONS_step_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."SALE_VALIDATIONS_step_enum" AS ENUM (
    'admin_validation',
    'environmental_visit',
    'delivery'
);



--
-- TOC entry 1264 (class 1247 OID 18515)
-- Name: SETTLEMENTS_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."SETTLEMENTS_status_enum" AS ENUM (
    'pending',
    'validated',
    'rejected'
);



--
-- TOC entry 1165 (class 1247 OID 18197)
-- Name: SOCIETYS_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."SOCIETYS_status_enum" AS ENUM (
    'active',
    'inactive'
);



--
-- TOC entry 1171 (class 1247 OID 18217)
-- Name: STAFF_SOCIETIES_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."STAFF_SOCIETIES_status_enum" AS ENUM (
    'active',
    'inactive'
);



--
-- TOC entry 1195 (class 1247 OID 18295)
-- Name: STAFF_ZONES_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."STAFF_ZONES_status_enum" AS ENUM (
    'active',
    'inactive'
);



--
-- TOC entry 1177 (class 1247 OID 18230)
-- Name: STAFF_role_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."STAFF_role_enum" AS ENUM (
    'super_admin',
    'gerente',
    'administrativo',
    'vendedor',
    'cobrador'
);



--
-- TOC entry 1189 (class 1247 OID 18279)
-- Name: ZONES_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."ZONES_status_enum" AS ENUM (
    'active',
    'inactive'
);



--
-- TOC entry 1344 (class 1247 OID 19025)
-- Name: cash_movement_type_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.cash_movement_type_enum AS ENUM (
    'income',
    'expense',
    'transfer'
);



--
-- TOC entry 1338 (class 1247 OID 19006)
-- Name: cashbox_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.cashbox_status_enum AS ENUM (
    'open',
    'closed'
);



--
-- TOC entry 1395 (class 1247 OID 19438)
-- Name: collection_schedule_type_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.collection_schedule_type_enum AS ENUM (
    'fixed_weekday',
    'monthly_range'
);



--
-- TOC entry 1311 (class 1247 OID 18801)
-- Name: daily_closure_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.daily_closure_status_enum AS ENUM (
    'pending',
    'validated',
    'rejected'
);



--
-- TOC entry 1326 (class 1247 OID 18958)
-- Name: failed_visit_reason_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.failed_visit_reason_enum AS ENUM (
    'client_absent',
    'refused_payment',
    'wrong_address',
    'other'
);



--
-- TOC entry 1299 (class 1247 OID 18748)
-- Name: installment_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.installment_status_enum AS ENUM (
    'pending',
    'paid',
    'overdue',
    'partial',
    'defaulted'
);



--
-- TOC entry 1359 (class 1247 OID 19073)
-- Name: notification_delivery_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.notification_delivery_status_enum AS ENUM (
    'pending',
    'sent',
    'read',
    'failed'
);



--
-- TOC entry 1353 (class 1247 OID 19052)
-- Name: notification_type_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.notification_type_enum AS ENUM (
    'payment',
    'closure',
    'sale',
    'system'
);



--
-- TOC entry 1290 (class 1247 OID 18725)
-- Name: payment_frequency_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.payment_frequency_enum AS ENUM (
    'weekly',
    'monthly',
    'daily',
    'biweekly'
);



--
-- TOC entry 1317 (class 1247 OID 18920)
-- Name: payment_method_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.payment_method_enum AS ENUM (
    'cash',
    'card',
    'transfer',
    'check',
    'mixed'
);



--
-- TOC entry 1284 (class 1247 OID 18689)
-- Name: product_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.product_status_enum AS ENUM (
    'active',
    'inactive'
);



--
-- TOC entry 1308 (class 1247 OID 18790)
-- Name: route_sheet_item_result_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.route_sheet_item_result_enum AS ENUM (
    'pending',
    'completed',
    'failed',
    'rescheduled'
);



--
-- TOC entry 1305 (class 1247 OID 18784)
-- Name: route_sheet_item_type_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.route_sheet_item_type_enum AS ENUM (
    'installment',
    'delivery'
);



--
-- TOC entry 1302 (class 1247 OID 18770)
-- Name: route_sheet_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.route_sheet_status_enum AS ENUM (
    'pending',
    'in_progress',
    'completed',
    'cancelled'
);



--
-- TOC entry 1287 (class 1247 OID 18702)
-- Name: sale_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.sale_status_enum AS ENUM (
    'pending_admin_validation',
    'rejected_admin',
    'pending_environmental_visit',
    'environmental_rejected',
    'pending_delivery',
    'delivered',
    'closed'
);



--
-- TOC entry 1314 (class 1247 OID 18811)
-- Name: settlement_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.settlement_status_enum AS ENUM (
    'pending',
    'validated',
    'rejected'
);



--
-- TOC entry 1281 (class 1247 OID 18680)
-- Name: staff_society_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.staff_society_status_enum AS ENUM (
    'active',
    'inactive'
);



--
-- TOC entry 1278 (class 1247 OID 18673)
-- Name: staff_zone_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.staff_zone_status_enum AS ENUM (
    'active',
    'inactive'
);



--
-- TOC entry 1368 (class 1247 OID 19108)
-- Name: supplier_invoice_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.supplier_invoice_status_enum AS ENUM (
    'pending',
    'partially_paid',
    'paid',
    'cancelled'
);



--
-- TOC entry 1296 (class 1247 OID 18738)
-- Name: validation_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.validation_status_enum AS ENUM (
    'pending',
    'approved',
    'rejected'
);



--
-- TOC entry 1293 (class 1247 OID 18731)
-- Name: validation_step_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.validation_step_enum AS ENUM (
    'admin_validation',
    'environmental_visit',
    'delivery'
);



--
-- TOC entry 1275 (class 1247 OID 18667)
-- Name: zone_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.zone_status_enum AS ENUM (
    'active',
    'inactive'
);





--
-- TOC entry 301 (class 1259 OID 19011)
-- Name: CASHBOX; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."CASHBOX" (
    cashbox_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    society_id uuid NOT NULL,
    staff_id uuid NOT NULL,
    opening_date date NOT NULL,
    opening_balance numeric(12,2) NOT NULL,
    closing_balance numeric(12,2),
    status public.cashbox_status_enum DEFAULT 'open'::public.cashbox_status_enum NOT NULL,
    closed_at timestamp with time zone,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    transfer_surcharge numeric(12,2) DEFAULT 0 NOT NULL,
    total_received numeric(12,2) DEFAULT 0 NOT NULL,
    transfer_surcharge_applied boolean DEFAULT false NOT NULL
);



--
-- TOC entry 302 (class 1259 OID 19031)
-- Name: CASH_MOVEMENTS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."CASH_MOVEMENTS" (
    movement_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    cashbox_id uuid NOT NULL,
    society_id uuid NOT NULL,
    staff_id uuid NOT NULL,
    type public.cash_movement_type_enum NOT NULL,
    amount numeric(12,2) NOT NULL,
    concept character varying(255) NOT NULL,
    related_payment_id uuid,
    related_supplier_payment_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 280 (class 1259 OID 18265)
-- Name: CLIENT; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."CLIENT" (
    client_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    name character varying,
    surname character varying,
    document_number character varying,
    address character varying,
    phone character varying,
    email character varying,
    support_dni boolean DEFAULT false NOT NULL,
    support_bill boolean DEFAULT false NOT NULL,
    support_visit boolean DEFAULT false NOT NULL,
    visit_name character varying,
    visit_date timestamp with time zone,
    observations text,
    zone_id uuid,
    society_id uuid,
    created_by uuid,
    updated_by uuid,
    verification_requested_by uuid,
    verification_requested_by_name character varying,
    verification_requested_at timestamp with time zone,
    verification_note text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    name_reference1 text DEFAULT ''::text NOT NULL,
    tel_reference1 text DEFAULT ''::text NOT NULL,
    address_reference1 text DEFAULT ''::text NOT NULL,
    name_reference2 text DEFAULT ''::text NOT NULL,
    tel_reference2 text DEFAULT ''::text NOT NULL,
    address_reference2 text DEFAULT ''::text NOT NULL,
    profession text,
    monthly_income text,
    payment_method text,
    income_dependents text,
    additional_income text,
    housing_situation text,
    contract_duration text,
    cuil text,
    active_credit boolean DEFAULT false NOT NULL
);



--
-- TOC entry 279 (class 1259 OID 18256)
-- Name: CLIENT_HISTORY; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."CLIENT_HISTORY" (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    client_id uuid NOT NULL,
    snapshot jsonb NOT NULL,
    action character varying NOT NULL,
    performed_by uuid NOT NULL,
    performed_by_name character varying NOT NULL,
    performed_at timestamp without time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 292 (class 1259 OID 18503)
-- Name: DAILY_CLOSURES; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."DAILY_CLOSURES" (
    closure_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    staff_id uuid NOT NULL,
    validated_by uuid,
    society_id uuid NOT NULL,
    closing_date date NOT NULL,
    total_collected numeric(12,2) NOT NULL,
    status public."DAILY_CLOSURES_status_enum" DEFAULT 'pending'::public."DAILY_CLOSURES_status_enum" NOT NULL,
    notes character varying,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 289 (class 1259 OID 18440)
-- Name: DELIVERY_ATTEMPTS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."DELIVERY_ATTEMPTS" (
    delivery_attempt_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    sale_id uuid NOT NULL,
    staff_id uuid NOT NULL,
    attempt_number integer NOT NULL,
    reason text NOT NULL,
    attempted_at timestamp with time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 298 (class 1259 OID 18967)
-- Name: FAILED_VISITS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."FAILED_VISITS" (
    failed_visit_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    route_sheet_item_id uuid NOT NULL,
    installment_id uuid,
    client_id uuid NOT NULL,
    staff_id uuid NOT NULL,
    society_id uuid NOT NULL,
    reason public.failed_visit_reason_enum DEFAULT 'other'::public.failed_visit_reason_enum NOT NULL,
    notes text,
    attempt_number integer NOT NULL,
    rescheduled_date date,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 309 (class 1259 OID 19239)
-- Name: FINANCING_CONFIGURATIONS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."FINANCING_CONFIGURATIONS" (
    financing_config_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    society_id uuid NOT NULL,
    name character varying(150) NOT NULL,
    financing_rate numeric(10,4) DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    is_global boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 310 (class 1259 OID 19252)
-- Name: FINANCING_CONFIG_PRODUCTS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."FINANCING_CONFIG_PRODUCTS" (
    financing_config_id uuid NOT NULL,
    product_id uuid NOT NULL
);



--
-- TOC entry 311 (class 1259 OID 19268)
-- Name: FINANCING_PLANS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."FINANCING_PLANS" (
    financing_plan_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    society_id uuid NOT NULL,
    name character varying(150) NOT NULL,
    financing_config_id uuid,
    payment_frequency public.payment_frequency_enum NOT NULL,
    installments_count integer NOT NULL,
    is_global boolean DEFAULT true NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    financing_rate numeric(10,4),
    CONSTRAINT chk_financing_plan_installments CHECK ((installments_count > 0))
);



--
-- TOC entry 312 (class 1259 OID 19287)
-- Name: FINANCING_PLAN_PRODUCTS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."FINANCING_PLAN_PRODUCTS" (
    financing_plan_id uuid NOT NULL,
    product_id uuid NOT NULL
);



--
-- TOC entry 286 (class 1259 OID 18395)
-- Name: INSTALLMENTS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."INSTALLMENTS" (
    installment_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    sale_id uuid NOT NULL,
    client_id uuid NOT NULL,
    society_id uuid NOT NULL,
    installment_number integer NOT NULL,
    amount numeric(12,2) NOT NULL,
    paid_amount numeric(12,2) DEFAULT '0'::numeric NOT NULL,
    remaining_amount numeric(12,2) NOT NULL,
    due_date date NOT NULL,
    payment_frequency public."INSTALLMENTS_payment_frequency_enum" NOT NULL,
    status public."INSTALLMENTS_status_enum" DEFAULT 'pending'::public."INSTALLMENTS_status_enum" NOT NULL,
    notes character varying,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    daily_late_interest_rate numeric(7,6) DEFAULT 0 NOT NULL,
    late_interest_amount numeric(12,2) DEFAULT 0 NOT NULL,
    late_interest_calculated_at date,
    is_refinanced boolean DEFAULT false NOT NULL,
    refinanced_at timestamp with time zone,
    refinancing_group_id uuid
);



--
-- TOC entry 316 (class 1259 OID 19458)
-- Name: MONTHLY_CLOSURES; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."MONTHLY_CLOSURES" (
    monthly_closure_id uuid DEFAULT gen_random_uuid() NOT NULL,
    society_id uuid NOT NULL,
    year integer NOT NULL,
    month integer NOT NULL,
    total_collected numeric(14,2) NOT NULL,
    daily_closures_count integer NOT NULL,
    closed_by uuid NOT NULL,
    closed_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 304 (class 1259 OID 19061)
-- Name: NOTIFICATIONS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."NOTIFICATIONS" (
    notification_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    society_id uuid NOT NULL,
    type public.notification_type_enum DEFAULT 'system'::public.notification_type_enum NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    related_entity_type character varying(100),
    related_entity_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 305 (class 1259 OID 19081)
-- Name: NOTIFICATION_DELIVERIES; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."NOTIFICATION_DELIVERIES" (
    delivery_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    notification_id uuid NOT NULL,
    staff_id uuid NOT NULL,
    status public.notification_delivery_status_enum DEFAULT 'pending'::public.notification_delivery_status_enum NOT NULL,
    sent_at timestamp with time zone,
    read_at timestamp with time zone,
    retry_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 296 (class 1259 OID 18931)
-- Name: PAYMENTS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."PAYMENTS" (
    payment_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    society_id uuid NOT NULL,
    client_id uuid NOT NULL,
    sale_id uuid NOT NULL,
    staff_id uuid NOT NULL,
    route_sheet_item_id uuid,
    amount numeric(12,2) NOT NULL,
    method public.payment_method_enum DEFAULT 'cash'::public.payment_method_enum NOT NULL,
    payment_date timestamp with time zone DEFAULT now() NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 297 (class 1259 OID 18948)
-- Name: PAYMENT_INSTALLMENT_APPLICATIONS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."PAYMENT_INSTALLMENT_APPLICATIONS" (
    application_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    payment_id uuid NOT NULL,
    installment_id uuid NOT NULL,
    applied_amount numeric(12,2) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 283 (class 1259 OID 18313)
-- Name: PRODUCTS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."PRODUCTS" (
    product_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    name character varying NOT NULL,
    brand character varying NOT NULL,
    model character varying NOT NULL,
    category character varying,
    description character varying,
    price numeric(12,2) NOT NULL,
    cost_price numeric(12,2),
    society_id uuid,
    status public."PRODUCTS_status_enum" DEFAULT 'active'::public."PRODUCTS_status_enum" NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    supplier_id uuid,
    is_returned boolean DEFAULT false NOT NULL
);

--
-- Name: PRODUCT_PRICE_HISTORY; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."PRODUCT_PRICE_HISTORY" (
    history_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    product_id uuid NOT NULL,
    society_id uuid NOT NULL,
    changed_by uuid NOT NULL,
    previous_price numeric(12,2) NOT NULL,
    new_price numeric(12,2) NOT NULL,
    change_type character varying(20) NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT "PK_product_price_history" PRIMARY KEY (history_id),
    CONSTRAINT "FK_product_price_history_product" FOREIGN KEY (product_id) REFERENCES public."PRODUCTS"(product_id) ON DELETE RESTRICT,
    CONSTRAINT "FK_product_price_history_society" FOREIGN KEY (society_id) REFERENCES public."SOCIETYS"(society_id) ON DELETE RESTRICT,
    CONSTRAINT "FK_product_price_history_staff" FOREIGN KEY (changed_by) REFERENCES public."STAFF"(staff_id) ON DELETE RESTRICT,
    CONSTRAINT "CHK_product_price_history_change_type" CHECK (change_type IN ('individual', 'bulk'))
);


--
-- TOC entry 315 (class 1259 OID 19447)
-- Name: PRODUCT_REPOSSESSIONS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."PRODUCT_REPOSSESSIONS" (
    repossession_id uuid DEFAULT gen_random_uuid() NOT NULL,
    society_id uuid NOT NULL,
    sale_id uuid NOT NULL,
    client_id uuid NOT NULL,
    registered_by uuid NOT NULL,
    cancelled_street_amount numeric(12,2) NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 313 (class 1259 OID 19303)
-- Name: PROMOTIONS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."PROMOTIONS" (
    promotion_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    society_id uuid NOT NULL,
    name character varying(150) NOT NULL,
    financing_plan_id uuid,
    discount_percentage numeric(10,4),
    payment_frequency public.payment_frequency_enum,
    installments_count integer,
    is_global boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_promotion_discount CHECK (((discount_percentage IS NULL) OR (discount_percentage >= ('-1'::integer)::numeric))),
    CONSTRAINT chk_promotion_installments CHECK (((installments_count IS NULL) OR (installments_count > 0)))
);



--
-- TOC entry 314 (class 1259 OID 19324)
-- Name: PROMOTION_PRODUCTS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."PROMOTION_PRODUCTS" (
    promotion_id uuid NOT NULL,
    product_id uuid NOT NULL
);



--
-- TOC entry 303 (class 1259 OID 19040)
-- Name: RECEIPTS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."RECEIPTS" (
    receipt_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    society_id uuid NOT NULL,
    receipt_number integer NOT NULL,
    payment_id uuid,
    supplier_payment_id uuid,
    amount numeric(12,2) NOT NULL,
    issued_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 290 (class 1259 OID 18459)
-- Name: ROUTE_SHEETS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."ROUTE_SHEETS" (
    route_sheet_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    society_id uuid NOT NULL,
    zone_id uuid NOT NULL,
    staff_id uuid NOT NULL,
    assigned_by uuid,
    route_date date NOT NULL,
    status public."ROUTE_SHEETS_status_enum" DEFAULT 'pending'::public."ROUTE_SHEETS_status_enum" NOT NULL,
    notes character varying,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 291 (class 1259 OID 18485)
-- Name: ROUTE_SHEET_ITEMS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."ROUTE_SHEET_ITEMS" (
    item_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    route_sheet_id uuid NOT NULL,
    client_id uuid NOT NULL,
    installment_id uuid,
    sale_id uuid,
    item_type public."ROUTE_SHEET_ITEMS_item_type_enum" NOT NULL,
    result public."ROUTE_SHEET_ITEMS_result_enum" DEFAULT 'pending'::public."ROUTE_SHEET_ITEMS_result_enum" NOT NULL,
    collected_amount numeric(12,2),
    notes character varying,
    visited_at timestamp with time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    product_delivered boolean,
    payment_received boolean
);



--
-- TOC entry 284 (class 1259 OID 18359)
-- Name: SALES; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."SALES" (
    sale_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    client_id uuid NOT NULL,
    staff_id uuid NOT NULL,
    society_id uuid NOT NULL,
    seller_commission_rate numeric(5,4) DEFAULT 0.1 NOT NULL,
    seller_commission numeric(12,2) NOT NULL,
    installment_amount numeric(12,2) NOT NULL,
    installments_count integer NOT NULL,
    payment_frequency public."SALES_payment_frequency_enum" NOT NULL,
    first_due_date date,
    sale_date timestamp with time zone NOT NULL,
    status public.sale_status_enum DEFAULT 'pending_admin_validation'::public.sale_status_enum NOT NULL,
    assigned_collector_id uuid,
    observation character varying,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    total_amount numeric(12,2),
    deliverydate date,
    financing_plan_id uuid,
    promotion_id uuid,
    collection_schedule_type public.collection_schedule_type_enum,
    collection_weekday smallint,
    payment_range_start_day smallint,
    payment_range_end_day smallint,
    manual_collection_date date,
    first_installment_on_delivery boolean DEFAULT true NOT NULL,
    second_due_date date,
    daily_late_interest_rate numeric(7,6) DEFAULT 0 NOT NULL,
    CONSTRAINT "CHK_sales_collection_weekday" CHECK (((collection_weekday IS NULL) OR ((collection_weekday >= 0) AND (collection_weekday <= 6)))),
    CONSTRAINT "CHK_sales_payment_range" CHECK ((((payment_range_start_day IS NULL) AND (payment_range_end_day IS NULL)) OR (((payment_range_start_day >= 1) AND (payment_range_start_day <= 31)) AND ((payment_range_end_day >= 1) AND (payment_range_end_day <= 31)) AND (payment_range_start_day <= payment_range_end_day))))
);



--
-- TOC entry 287 (class 1259 OID 18407)
-- Name: SALE_HISTORY; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."SALE_HISTORY" (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    sale_id uuid NOT NULL,
    action character varying NOT NULL,
    snapshot jsonb NOT NULL,
    performed_by uuid NOT NULL,
    performed_by_name character varying NOT NULL,
    performed_at timestamp without time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 285 (class 1259 OID 18371)
-- Name: SALE_PRODUCTS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."SALE_PRODUCTS" (
    sale_product_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    sale_id uuid NOT NULL,
    product_id uuid NOT NULL,
    quantity integer NOT NULL,
    unit_price numeric(12,2) NOT NULL,
    subtotal numeric(12,2) NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    custom_details jsonb
);



--
-- TOC entry 288 (class 1259 OID 18431)
-- Name: SALE_VALIDATIONS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."SALE_VALIDATIONS" (
    validation_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    sale_id uuid NOT NULL,
    staff_id uuid NOT NULL,
    step public."SALE_VALIDATIONS_step_enum" NOT NULL,
    status public."SALE_VALIDATIONS_status_enum" NOT NULL,
    observations text,
    validated_at timestamp with time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    dni_copy_received boolean,
    contract_received boolean,
    utility_bill_received boolean
);



--
-- TOC entry 293 (class 1259 OID 18521)
-- Name: SETTLEMENTS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."SETTLEMENTS" (
    settlement_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    closure_id uuid NOT NULL,
    staff_id uuid NOT NULL,
    society_id uuid NOT NULL,
    settlement_date date NOT NULL,
    amount_due numeric(12,2) NOT NULL,
    amount_collected numeric(12,2) NOT NULL,
    outstanding_debt numeric(12,2) NOT NULL,
    status public."SETTLEMENTS_status_enum" DEFAULT 'pending'::public."SETTLEMENTS_status_enum" NOT NULL,
    notes character varying,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 276 (class 1259 OID 18201)
-- Name: SOCIETYS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."SOCIETYS" (
    society_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    name character varying NOT NULL,
    business_name character varying NOT NULL,
    tax_id character varying NOT NULL,
    address character varying,
    phone character varying,
    email character varying,
    status public."SOCIETYS_status_enum" DEFAULT 'active'::public."SOCIETYS_status_enum" NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    default_daily_late_interest_rate numeric(12,6) DEFAULT 0 NOT NULL
);



--
-- TOC entry 278 (class 1259 OID 18241)
-- Name: STAFF; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."STAFF" (
    staff_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    name character varying NOT NULL,
    dni character varying NOT NULL,
    email character varying NOT NULL,
    password_hash character varying NOT NULL,
    role public."STAFF_role_enum" NOT NULL,
    society_id uuid,
    phone character varying,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 277 (class 1259 OID 18221)
-- Name: STAFF_SOCIETIES; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."STAFF_SOCIETIES" (
    staff_society_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    staff_id uuid NOT NULL,
    society_id uuid NOT NULL,
    status public."STAFF_SOCIETIES_status_enum" DEFAULT 'active'::public."STAFF_SOCIETIES_status_enum" NOT NULL,
    assigned_at timestamp without time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 282 (class 1259 OID 18299)
-- Name: STAFF_ZONES; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."STAFF_ZONES" (
    staff_zone_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    staff_id uuid NOT NULL,
    zone_id uuid NOT NULL,
    status public."STAFF_ZONES_status_enum" DEFAULT 'active'::public."STAFF_ZONES_status_enum" NOT NULL,
    assigned_at timestamp without time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 299 (class 1259 OID 18980)
-- Name: SUPPLIERS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."SUPPLIERS" (
    supplier_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    society_id uuid NOT NULL,
    name character varying(255) NOT NULL,
    tax_id character varying(50),
    phone character varying(50),
    email character varying(255),
    address character varying(255),
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 307 (class 1259 OID 19117)
-- Name: SUPPLIER_INVOICES; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."SUPPLIER_INVOICES" (
    supplier_invoice_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    society_id uuid NOT NULL,
    supplier_id uuid NOT NULL,
    invoice_number character varying(100) NOT NULL,
    issue_date date NOT NULL,
    due_date date,
    total_amount numeric(12,2) NOT NULL,
    status public.supplier_invoice_status_enum DEFAULT 'pending'::public.supplier_invoice_status_enum NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 308 (class 1259 OID 19131)
-- Name: SUPPLIER_INVOICE_PAYMENT_APPLICATIONS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."SUPPLIER_INVOICE_PAYMENT_APPLICATIONS" (
    application_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    supplier_payment_id uuid NOT NULL,
    supplier_invoice_id uuid NOT NULL,
    applied_amount numeric(12,2) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 300 (class 1259 OID 18992)
-- Name: SUPPLIER_PAYMENTS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."SUPPLIER_PAYMENTS" (
    supplier_payment_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    supplier_id uuid NOT NULL,
    society_id uuid NOT NULL,
    staff_id uuid NOT NULL,
    amount numeric(12,2) NOT NULL,
    method public.payment_method_enum DEFAULT 'cash'::public.payment_method_enum NOT NULL,
    payment_date timestamp with time zone DEFAULT now() NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 306 (class 1259 OID 19093)
-- Name: USER_CONFIGURATIONS; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."USER_CONFIGURATIONS" (
    user_configuration_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    staff_id uuid NOT NULL,
    dashboard_preferences jsonb DEFAULT '{}'::jsonb NOT NULL,
    theme character varying(20) DEFAULT 'light'::character varying NOT NULL,
    notification_preferences jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 281 (class 1259 OID 18283)
-- Name: ZONES; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public."ZONES" (
    zone_id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    society_id uuid NOT NULL,
    name character varying NOT NULL,
    description character varying,
    status public."ZONES_status_enum" DEFAULT 'active'::public."ZONES_status_enum" NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);



--
-- TOC entry 295 (class 1259 OID 18655)
-- Name: CASHBOX CASHBOX_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."CASHBOX"
    ADD CONSTRAINT "CASHBOX_pkey" PRIMARY KEY (cashbox_id);


--
-- TOC entry 4105 (class 2606 OID 19037)
-- Name: CASH_MOVEMENTS CASH_MOVEMENTS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."CASH_MOVEMENTS"
    ADD CONSTRAINT "CASH_MOVEMENTS_pkey" PRIMARY KEY (movement_id);


--
-- TOC entry 4089 (class 2606 OID 18976)
-- Name: FAILED_VISITS FAILED_VISITS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."FAILED_VISITS"
    ADD CONSTRAINT "FAILED_VISITS_pkey" PRIMARY KEY (failed_visit_id);


--
-- TOC entry 4133 (class 2606 OID 19249)
-- Name: FINANCING_CONFIGURATIONS FINANCING_CONFIGURATIONS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."FINANCING_CONFIGURATIONS"
    ADD CONSTRAINT "FINANCING_CONFIGURATIONS_pkey" PRIMARY KEY (financing_config_id);


--
-- TOC entry 4137 (class 2606 OID 19256)
-- Name: FINANCING_CONFIG_PRODUCTS FINANCING_CONFIG_PRODUCTS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."FINANCING_CONFIG_PRODUCTS"
    ADD CONSTRAINT "FINANCING_CONFIG_PRODUCTS_pkey" PRIMARY KEY (financing_config_id, product_id);


--
-- TOC entry 4140 (class 2606 OID 19278)
-- Name: FINANCING_PLANS FINANCING_PLANS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."FINANCING_PLANS"
    ADD CONSTRAINT "FINANCING_PLANS_pkey" PRIMARY KEY (financing_plan_id);


--
-- TOC entry 4145 (class 2606 OID 19291)
-- Name: FINANCING_PLAN_PRODUCTS FINANCING_PLAN_PRODUCTS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."FINANCING_PLAN_PRODUCTS"
    ADD CONSTRAINT "FINANCING_PLAN_PRODUCTS_pkey" PRIMARY KEY (financing_plan_id, product_id);


--
-- TOC entry 4161 (class 2606 OID 19464)
-- Name: MONTHLY_CLOSURES MONTHLY_CLOSURES_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."MONTHLY_CLOSURES"
    ADD CONSTRAINT "MONTHLY_CLOSURES_pkey" PRIMARY KEY (monthly_closure_id);


--
-- TOC entry 4114 (class 2606 OID 19070)
-- Name: NOTIFICATIONS NOTIFICATIONS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."NOTIFICATIONS"
    ADD CONSTRAINT "NOTIFICATIONS_pkey" PRIMARY KEY (notification_id);


--
-- TOC entry 4117 (class 2606 OID 19090)
-- Name: NOTIFICATION_DELIVERIES NOTIFICATION_DELIVERIES_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."NOTIFICATION_DELIVERIES"
    ADD CONSTRAINT "NOTIFICATION_DELIVERIES_pkey" PRIMARY KEY (delivery_id);


--
-- TOC entry 4078 (class 2606 OID 18942)
-- Name: PAYMENTS PAYMENTS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."PAYMENTS"
    ADD CONSTRAINT "PAYMENTS_pkey" PRIMARY KEY (payment_id);


--
-- TOC entry 4085 (class 2606 OID 18954)
-- Name: PAYMENT_INSTALLMENT_APPLICATIONS PAYMENT_INSTALLMENT_APPLICATIONS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."PAYMENT_INSTALLMENT_APPLICATIONS"
    ADD CONSTRAINT "PAYMENT_INSTALLMENT_APPLICATIONS_pkey" PRIMARY KEY (application_id);


--
-- TOC entry 4003 (class 2606 OID 18228)
-- Name: STAFF_SOCIETIES PK_02094e45f9438bcad466234f0ea; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."STAFF_SOCIETIES"
    ADD CONSTRAINT "PK_02094e45f9438bcad466234f0ea" PRIMARY KEY (staff_society_id);


--
-- TOC entry 4007 (class 2606 OID 18251)
-- Name: STAFF PK_280bb2901825cd108a814d22d62; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."STAFF"
    ADD CONSTRAINT "PK_280bb2901825cd108a814d22d62" PRIMARY KEY (staff_id);


--
-- TOC entry 4053 (class 2606 OID 18448)
-- Name: DELIVERY_ATTEMPTS PK_3fcaea67d908fd246181647d98d; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."DELIVERY_ATTEMPTS"
    ADD CONSTRAINT "PK_3fcaea67d908fd246181647d98d" PRIMARY KEY (delivery_attempt_id);


--
-- TOC entry 4065 (class 2606 OID 18513)
-- Name: DAILY_CLOSURES PK_5754d4c3ebab6dbc316254dad9f; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."DAILY_CLOSURES"
    ADD CONSTRAINT "PK_5754d4c3ebab6dbc316254dad9f" PRIMARY KEY (closure_id);


--
-- TOC entry 4013 (class 2606 OID 18264)
-- Name: CLIENT_HISTORY PK_6341138fdf111986047ac17fc65; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."CLIENT_HISTORY"
    ADD CONSTRAINT "PK_6341138fdf111986047ac17fc65" PRIMARY KEY (id);


--
-- TOC entry 4050 (class 2606 OID 18439)
-- Name: SALE_VALIDATIONS PK_6c38429d9635a7d9f51d375acef; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SALE_VALIDATIONS"
    ADD CONSTRAINT "PK_6c38429d9635a7d9f51d375acef" PRIMARY KEY (validation_id);


--
-- TOC entry 4056 (class 2606 OID 18469)
-- Name: ROUTE_SHEETS PK_867b0b6cefa30ec9386313206c8; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."ROUTE_SHEETS"
    ADD CONSTRAINT "PK_867b0b6cefa30ec9386313206c8" PRIMARY KEY (route_sheet_id);


--
-- TOC entry 4076 (class 2606 OID 18662)
-- Name: PRODUCTS PK_9d4a1bcc10c7793a3917e6861b1; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."PRODUCTS"
    ADD CONSTRAINT "PK_9d4a1bcc10c7793a3917e6861b1" PRIMARY KEY (product_id);


--
-- TOC entry 4047 (class 2606 OID 18415)
-- Name: SALE_HISTORY PK_b81bcc4ff875d51904c000a7cdf; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SALE_HISTORY"
    ADD CONSTRAINT "PK_b81bcc4ff875d51904c000a7cdf" PRIMARY KEY (id);


--
-- TOC entry 4021 (class 2606 OID 18293)
-- Name: ZONES PK_c2cefb95af59a2c8e40fd86fea7; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."ZONES"
    ADD CONSTRAINT "PK_c2cefb95af59a2c8e40fd86fea7" PRIMARY KEY (zone_id);


--
-- TOC entry 3997 (class 2606 OID 18211)
-- Name: SOCIETYS PK_d22170fe0929bfef9b37a7599cf; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SOCIETYS"
    ADD CONSTRAINT "PK_d22170fe0929bfef9b37a7599cf" PRIMARY KEY (society_id);


--
-- TOC entry 4024 (class 2606 OID 18306)
-- Name: STAFF_ZONES PK_d4470588b365c04990a3ac1ec78; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."STAFF_ZONES"
    ADD CONSTRAINT "PK_d4470588b365c04990a3ac1ec78" PRIMARY KEY (staff_zone_id);


--
-- TOC entry 4016 (class 2606 OID 18277)
-- Name: CLIENT PK_d49cdf4ff5da8b8314a9e3bfc0e; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."CLIENT"
    ADD CONSTRAINT "PK_d49cdf4ff5da8b8314a9e3bfc0e" PRIMARY KEY (client_id);


--
-- TOC entry 4035 (class 2606 OID 18377)
-- Name: SALE_PRODUCTS PK_de07a65baeff8cb1a16d3b3a45d; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SALE_PRODUCTS"
    ADD CONSTRAINT "PK_de07a65baeff8cb1a16d3b3a45d" PRIMARY KEY (sale_product_id);


--
-- TOC entry 4041 (class 2606 OID 18406)
-- Name: INSTALLMENTS PK_e49afa6c27782efe9b2d179a440; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."INSTALLMENTS"
    ADD CONSTRAINT "PK_e49afa6c27782efe9b2d179a440" PRIMARY KEY (installment_id);


--
-- TOC entry 4062 (class 2606 OID 18495)
-- Name: ROUTE_SHEET_ITEMS PK_f940127bdf3431ffea5eef601c4; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."ROUTE_SHEET_ITEMS"
    ADD CONSTRAINT "PK_f940127bdf3431ffea5eef601c4" PRIMARY KEY (item_id);


--
-- TOC entry 4070 (class 2606 OID 18531)
-- Name: SETTLEMENTS PK_fb52d115e1b80d22821d8de4bf7; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SETTLEMENTS"
    ADD CONSTRAINT "PK_fb52d115e1b80d22821d8de4bf7" PRIMARY KEY (settlement_id);


--
-- TOC entry 4031 (class 2606 OID 18370)
-- Name: SALES PK_fda4f47222d8ea7e8f0eaa08a6f; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SALES"
    ADD CONSTRAINT "PK_fda4f47222d8ea7e8f0eaa08a6f" PRIMARY KEY (sale_id);


--
-- TOC entry 4157 (class 2606 OID 19455)
-- Name: PRODUCT_REPOSSESSIONS PRODUCT_REPOSSESSIONS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."PRODUCT_REPOSSESSIONS"
    ADD CONSTRAINT "PRODUCT_REPOSSESSIONS_pkey" PRIMARY KEY (repossession_id);


--
-- TOC entry 4148 (class 2606 OID 19314)
-- Name: PROMOTIONS PROMOTIONS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."PROMOTIONS"
    ADD CONSTRAINT "PROMOTIONS_pkey" PRIMARY KEY (promotion_id);


--
-- TOC entry 4154 (class 2606 OID 19328)
-- Name: PROMOTION_PRODUCTS PROMOTION_PRODUCTS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."PROMOTION_PRODUCTS"
    ADD CONSTRAINT "PROMOTION_PRODUCTS_pkey" PRIMARY KEY (promotion_id, product_id);


--
-- TOC entry 4109 (class 2606 OID 19047)
-- Name: RECEIPTS RECEIPTS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."RECEIPTS"
    ADD CONSTRAINT "RECEIPTS_pkey" PRIMARY KEY (receipt_id);


--
-- TOC entry 4094 (class 2606 OID 18990)
-- Name: SUPPLIERS SUPPLIERS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SUPPLIERS"
    ADD CONSTRAINT "SUPPLIERS_pkey" PRIMARY KEY (supplier_id);


--
-- TOC entry 4124 (class 2606 OID 19127)
-- Name: SUPPLIER_INVOICES SUPPLIER_INVOICES_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SUPPLIER_INVOICES"
    ADD CONSTRAINT "SUPPLIER_INVOICES_pkey" PRIMARY KEY (supplier_invoice_id);


--
-- TOC entry 4129 (class 2606 OID 19137)
-- Name: SUPPLIER_INVOICE_PAYMENT_APPLICATIONS SUPPLIER_INVOICE_PAYMENT_APPLICATIONS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SUPPLIER_INVOICE_PAYMENT_APPLICATIONS"
    ADD CONSTRAINT "SUPPLIER_INVOICE_PAYMENT_APPLICATIONS_pkey" PRIMARY KEY (application_id);


--
-- TOC entry 4097 (class 2606 OID 19002)
-- Name: SUPPLIER_PAYMENTS SUPPLIER_PAYMENTS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SUPPLIER_PAYMENTS"
    ADD CONSTRAINT "SUPPLIER_PAYMENTS_pkey" PRIMARY KEY (supplier_payment_id);


--
-- TOC entry 3999 (class 2606 OID 18215)
-- Name: SOCIETYS UQ_2c3493e82867f8575240129b77e; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SOCIETYS"
    ADD CONSTRAINT "UQ_2c3493e82867f8575240129b77e" UNIQUE (tax_id);


--
-- TOC entry 4009 (class 2606 OID 18253)
-- Name: STAFF UQ_75303d6b9690b692579f8ec2555; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."STAFF"
    ADD CONSTRAINT "UQ_75303d6b9690b692579f8ec2555" UNIQUE (dni);


--
-- TOC entry 4001 (class 2606 OID 18213)
-- Name: SOCIETYS UQ_b14a9e5c11948b8f73ca23888b1; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SOCIETYS"
    ADD CONSTRAINT "UQ_b14a9e5c11948b8f73ca23888b1" UNIQUE (name);


--
-- TOC entry 4011 (class 2606 OID 18255)
-- Name: STAFF UQ_c1b1d6b9306bf48106d89b8f284; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."STAFF"
    ADD CONSTRAINT "UQ_c1b1d6b9306bf48106d89b8f284" UNIQUE (email);


--
-- TOC entry 4163 (class 2606 OID 19466)
-- Name: MONTHLY_CLOSURES UQ_monthly_closure_period; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."MONTHLY_CLOSURES"
    ADD CONSTRAINT "UQ_monthly_closure_period" UNIQUE (society_id, year, month);


--
-- TOC entry 4159 (class 2606 OID 19457)
-- Name: PRODUCT_REPOSSESSIONS UQ_product_repossession_sale; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."PRODUCT_REPOSSESSIONS"
    ADD CONSTRAINT "UQ_product_repossession_sale" UNIQUE (sale_id);


--
-- TOC entry 4121 (class 2606 OID 19105)
-- Name: USER_CONFIGURATIONS USER_CONFIGURATIONS_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."USER_CONFIGURATIONS"
    ADD CONSTRAINT "USER_CONFIGURATIONS_pkey" PRIMARY KEY (user_configuration_id);


--
-- TOC entry 4037 (class 1259 OID 19473)
-- Name: IDX_installments_due_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_installments_due_date" ON public."INSTALLMENTS" USING btree (due_date);


--
-- TOC entry 4038 (class 1259 OID 19472)
-- Name: IDX_installments_refinancing_group; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_installments_refinancing_group" ON public."INSTALLMENTS" USING btree (refinancing_group_id);


--
-- TOC entry 4039 (class 1259 OID 19474)
-- Name: IDX_installments_sale_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_installments_sale_id" ON public."INSTALLMENTS" USING btree (sale_id);


--
-- TOC entry 4106 (class 1259 OID 19038)
-- Name: idx_cash_movements_cashbox; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cash_movements_cashbox ON public."CASH_MOVEMENTS" USING btree (cashbox_id);


--
-- TOC entry 4107 (class 1259 OID 19039)
-- Name: idx_cash_movements_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cash_movements_society ON public."CASH_MOVEMENTS" USING btree (society_id);


--
-- TOC entry 4102 (class 1259 OID 19023)
-- Name: idx_cashbox_opening_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cashbox_opening_date ON public."CASHBOX" USING btree (opening_date);


--
-- TOC entry 4103 (class 1259 OID 19022)
-- Name: idx_cashbox_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cashbox_society ON public."CASHBOX" USING btree (society_id);


--
-- TOC entry 4017 (class 1259 OID 18664)
-- Name: idx_client_document_number; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_client_document_number ON public."CLIENT" USING btree (document_number);


--
-- TOC entry 4014 (class 1259 OID 18665)
-- Name: idx_client_history_client_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_client_history_client_id ON public."CLIENT_HISTORY" USING btree (client_id);


--
-- TOC entry 4018 (class 1259 OID 18663)
-- Name: idx_client_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_client_society ON public."CLIENT" USING btree (society_id);


--
-- TOC entry 4019 (class 1259 OID 18687)
-- Name: idx_client_zone; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_client_zone ON public."CLIENT" USING btree (zone_id);


--
-- TOC entry 4066 (class 1259 OID 18809)
-- Name: idx_daily_closures_closing_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_daily_closures_closing_date ON public."DAILY_CLOSURES" USING btree (closing_date);


--
-- TOC entry 4067 (class 1259 OID 18808)
-- Name: idx_daily_closures_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_daily_closures_society ON public."DAILY_CLOSURES" USING btree (society_id);


--
-- TOC entry 4068 (class 1259 OID 18807)
-- Name: idx_daily_closures_staff; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_daily_closures_staff ON public."DAILY_CLOSURES" USING btree (staff_id);


--
-- TOC entry 4054 (class 1259 OID 18746)
-- Name: idx_delivery_attempts_sale; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_delivery_attempts_sale ON public."DELIVERY_ATTEMPTS" USING btree (sale_id);


--
-- TOC entry 4090 (class 1259 OID 18977)
-- Name: idx_failed_visits_route_sheet_item; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_failed_visits_route_sheet_item ON public."FAILED_VISITS" USING btree (route_sheet_item_id);


--
-- TOC entry 4091 (class 1259 OID 18978)
-- Name: idx_failed_visits_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_failed_visits_society ON public."FAILED_VISITS" USING btree (society_id);


--
-- TOC entry 4092 (class 1259 OID 18979)
-- Name: idx_failed_visits_staff; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_failed_visits_staff ON public."FAILED_VISITS" USING btree (staff_id);


--
-- TOC entry 4138 (class 1259 OID 19267)
-- Name: idx_financing_config_products_product; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_financing_config_products_product ON public."FINANCING_CONFIG_PRODUCTS" USING btree (product_id);


--
-- TOC entry 4134 (class 1259 OID 19250)
-- Name: idx_financing_config_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_financing_config_society ON public."FINANCING_CONFIGURATIONS" USING btree (society_id);


--
-- TOC entry 4146 (class 1259 OID 19302)
-- Name: idx_financing_plan_products_product; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_financing_plan_products_product ON public."FINANCING_PLAN_PRODUCTS" USING btree (product_id);


--
-- TOC entry 4141 (class 1259 OID 19285)
-- Name: idx_financing_plans_financing; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_financing_plans_financing ON public."FINANCING_PLANS" USING btree (financing_config_id);


--
-- TOC entry 4142 (class 1259 OID 19284)
-- Name: idx_financing_plans_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_financing_plans_society ON public."FINANCING_PLANS" USING btree (society_id);


--
-- TOC entry 4042 (class 1259 OID 18760)
-- Name: idx_installments_client; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_installments_client ON public."INSTALLMENTS" USING btree (client_id);


--
-- TOC entry 4043 (class 1259 OID 18762)
-- Name: idx_installments_due_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_installments_due_date ON public."INSTALLMENTS" USING btree (due_date);


--
-- TOC entry 4044 (class 1259 OID 18759)
-- Name: idx_installments_sale; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_installments_sale ON public."INSTALLMENTS" USING btree (sale_id);


--
-- TOC entry 4045 (class 1259 OID 18761)
-- Name: idx_installments_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_installments_society ON public."INSTALLMENTS" USING btree (society_id);


--
-- TOC entry 4118 (class 1259 OID 19091)
-- Name: idx_notification_deliveries_notification; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notification_deliveries_notification ON public."NOTIFICATION_DELIVERIES" USING btree (notification_id);


--
-- TOC entry 4119 (class 1259 OID 19092)
-- Name: idx_notification_deliveries_staff; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notification_deliveries_staff ON public."NOTIFICATION_DELIVERIES" USING btree (staff_id);


--
-- TOC entry 4115 (class 1259 OID 19071)
-- Name: idx_notifications_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notifications_society ON public."NOTIFICATIONS" USING btree (society_id);


--
-- TOC entry 4086 (class 1259 OID 18956)
-- Name: idx_payment_installment_apps_installment; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_payment_installment_apps_installment ON public."PAYMENT_INSTALLMENT_APPLICATIONS" USING btree (installment_id);


--
-- TOC entry 4087 (class 1259 OID 18955)
-- Name: idx_payment_installment_apps_payment; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_payment_installment_apps_payment ON public."PAYMENT_INSTALLMENT_APPLICATIONS" USING btree (payment_id);


--
-- TOC entry 4079 (class 1259 OID 18944)
-- Name: idx_payments_client; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_payments_client ON public."PAYMENTS" USING btree (client_id);


--
-- TOC entry 4080 (class 1259 OID 18947)
-- Name: idx_payments_route_sheet_item; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_payments_route_sheet_item ON public."PAYMENTS" USING btree (route_sheet_item_id);


--
-- TOC entry 4081 (class 1259 OID 18945)
-- Name: idx_payments_sale; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_payments_sale ON public."PAYMENTS" USING btree (sale_id);


--
-- TOC entry 4082 (class 1259 OID 18943)
-- Name: idx_payments_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_payments_society ON public."PAYMENTS" USING btree (society_id);


--
-- TOC entry 4083 (class 1259 OID 18946)
-- Name: idx_payments_staff; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_payments_staff ON public."PAYMENTS" USING btree (staff_id);


--
-- TOC entry 4029 (class 1259 OID 18693)
-- Name: idx_products_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_products_society ON public."PRODUCTS" USING btree (society_id);

--
-- Name: IDX_product_price_history_product_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_product_price_history_product_date" ON public."PRODUCT_PRICE_HISTORY" USING btree (product_id, created_at DESC);

--
-- Name: IDX_product_price_history_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_product_price_history_society" ON public."PRODUCT_PRICE_HISTORY" USING btree (society_id);


--
-- TOC entry 4155 (class 1259 OID 19339)
-- Name: idx_promotion_products_product; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_promotion_products_product ON public."PROMOTION_PRODUCTS" USING btree (product_id);


--
-- TOC entry 4149 (class 1259 OID 19322)
-- Name: idx_promotions_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_promotions_active ON public."PROMOTIONS" USING btree (society_id, is_active);


--
-- TOC entry 4150 (class 1259 OID 19321)
-- Name: idx_promotions_plan; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_promotions_plan ON public."PROMOTIONS" USING btree (financing_plan_id);


--
-- TOC entry 4151 (class 1259 OID 19320)
-- Name: idx_promotions_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_promotions_society ON public."PROMOTIONS" USING btree (society_id);


--
-- TOC entry 4110 (class 1259 OID 19049)
-- Name: idx_receipts_payment; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_receipts_payment ON public."RECEIPTS" USING btree (payment_id);


--
-- TOC entry 4111 (class 1259 OID 19050)
-- Name: idx_receipts_supplier_payment; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_receipts_supplier_payment ON public."RECEIPTS" USING btree (supplier_payment_id);


--
-- TOC entry 4063 (class 1259 OID 18799)
-- Name: idx_route_sheet_items_route_sheet; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_route_sheet_items_route_sheet ON public."ROUTE_SHEET_ITEMS" USING btree (route_sheet_id);


--
-- TOC entry 4057 (class 1259 OID 18782)
-- Name: idx_route_sheets_route_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_route_sheets_route_date ON public."ROUTE_SHEETS" USING btree (route_date);


--
-- TOC entry 4058 (class 1259 OID 18779)
-- Name: idx_route_sheets_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_route_sheets_society ON public."ROUTE_SHEETS" USING btree (society_id);


--
-- TOC entry 4059 (class 1259 OID 18781)
-- Name: idx_route_sheets_staff; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_route_sheets_staff ON public."ROUTE_SHEETS" USING btree (staff_id);


--
-- TOC entry 4060 (class 1259 OID 18780)
-- Name: idx_route_sheets_zone; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_route_sheets_zone ON public."ROUTE_SHEETS" USING btree (zone_id);


--
-- TOC entry 4048 (class 1259 OID 18763)
-- Name: idx_sale_history_sale; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sale_history_sale ON public."SALE_HISTORY" USING btree (sale_id);


--
-- TOC entry 4036 (class 1259 OID 18729)
-- Name: idx_sale_products_sale; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sale_products_sale ON public."SALE_PRODUCTS" USING btree (sale_id);


--
-- TOC entry 4051 (class 1259 OID 18745)
-- Name: idx_sale_validations_sale; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sale_validations_sale ON public."SALE_VALIDATIONS" USING btree (sale_id);


--
-- TOC entry 4032 (class 1259 OID 19340)
-- Name: idx_sales_financing_plan; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sales_financing_plan ON public."SALES" USING btree (financing_plan_id);


--
-- TOC entry 4033 (class 1259 OID 19341)
-- Name: idx_sales_promotion; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sales_promotion ON public."SALES" USING btree (promotion_id);


--
-- TOC entry 4071 (class 1259 OID 18817)
-- Name: idx_settlements_closure; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_settlements_closure ON public."SETTLEMENTS" USING btree (closure_id);


--
-- TOC entry 4072 (class 1259 OID 18819)
-- Name: idx_settlements_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_settlements_society ON public."SETTLEMENTS" USING btree (society_id);


--
-- TOC entry 4073 (class 1259 OID 18818)
-- Name: idx_settlements_staff; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_settlements_staff ON public."SETTLEMENTS" USING btree (staff_id);


--
-- TOC entry 4004 (class 1259 OID 18686)
-- Name: idx_staff_societies_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_staff_societies_society ON public."STAFF_SOCIETIES" USING btree (society_id);


--
-- TOC entry 4005 (class 1259 OID 18685)
-- Name: idx_staff_societies_staff; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_staff_societies_staff ON public."STAFF_SOCIETIES" USING btree (staff_id);


--
-- TOC entry 4025 (class 1259 OID 18677)
-- Name: idx_staff_zones_staff; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_staff_zones_staff ON public."STAFF_ZONES" USING btree (staff_id);


--
-- TOC entry 4026 (class 1259 OID 18678)
-- Name: idx_staff_zones_zone; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_staff_zones_zone ON public."STAFF_ZONES" USING btree (zone_id);


--
-- TOC entry 4130 (class 1259 OID 19139)
-- Name: idx_supplier_invoice_apps_invoice; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_supplier_invoice_apps_invoice ON public."SUPPLIER_INVOICE_PAYMENT_APPLICATIONS" USING btree (supplier_invoice_id);


--
-- TOC entry 4131 (class 1259 OID 19138)
-- Name: idx_supplier_invoice_apps_payment; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_supplier_invoice_apps_payment ON public."SUPPLIER_INVOICE_PAYMENT_APPLICATIONS" USING btree (supplier_payment_id);


--
-- TOC entry 4125 (class 1259 OID 19128)
-- Name: idx_supplier_invoices_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_supplier_invoices_society ON public."SUPPLIER_INVOICES" USING btree (society_id);


--
-- TOC entry 4126 (class 1259 OID 19129)
-- Name: idx_supplier_invoices_supplier; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_supplier_invoices_supplier ON public."SUPPLIER_INVOICES" USING btree (supplier_id);


--
-- TOC entry 4098 (class 1259 OID 19004)
-- Name: idx_supplier_payments_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_supplier_payments_society ON public."SUPPLIER_PAYMENTS" USING btree (society_id);


--
-- TOC entry 4099 (class 1259 OID 19003)
-- Name: idx_supplier_payments_supplier; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_supplier_payments_supplier ON public."SUPPLIER_PAYMENTS" USING btree (supplier_id);


--
-- TOC entry 4095 (class 1259 OID 18991)
-- Name: idx_suppliers_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_suppliers_society ON public."SUPPLIERS" USING btree (society_id);


--
-- TOC entry 4022 (class 1259 OID 18671)
-- Name: idx_zones_society; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_zones_society ON public."ZONES" USING btree (society_id);


--
-- TOC entry 4135 (class 1259 OID 19251)
-- Name: uq_financing_config_society_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_financing_config_society_name ON public."FINANCING_CONFIGURATIONS" USING btree (society_id, lower((name)::text));


--
-- TOC entry 4143 (class 1259 OID 19286)
-- Name: uq_financing_plans_society_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_financing_plans_society_name ON public."FINANCING_PLANS" USING btree (society_id, lower((name)::text));


--
-- TOC entry 4152 (class 1259 OID 19323)
-- Name: uq_promotions_society_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_promotions_society_name ON public."PROMOTIONS" USING btree (society_id, lower((name)::text));


--
-- TOC entry 4112 (class 1259 OID 19048)
-- Name: uq_receipts_society_number; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_receipts_society_number ON public."RECEIPTS" USING btree (society_id, receipt_number);


--
-- TOC entry 4074 (class 1259 OID 18820)
-- Name: uq_settlements_closure; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_settlements_closure ON public."SETTLEMENTS" USING btree (closure_id);


--
-- TOC entry 4127 (class 1259 OID 19130)
-- Name: uq_supplier_invoices_supplier_number; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_supplier_invoices_supplier_number ON public."SUPPLIER_INVOICES" USING btree (supplier_id, invoice_number);


--
-- TOC entry 4122 (class 1259 OID 19106)
-- Name: uq_user_configurations_staff; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_user_configurations_staff ON public."USER_CONFIGURATIONS" USING btree (staff_id);


--
-- TOC entry 4167 (class 2606 OID 18542)
-- Name: SALE_PRODUCTS FK_8703bd3c54725d4238a97a3d2f4; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SALE_PRODUCTS"
    ADD CONSTRAINT "FK_8703bd3c54725d4238a97a3d2f4" FOREIGN KEY (product_id) REFERENCES public."PRODUCTS"(product_id);


--
-- TOC entry 4164 (class 2606 OID 18764)
-- Name: SALES FK_87234697842cfe03574cccfdb94; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SALES"
    ADD CONSTRAINT "FK_87234697842cfe03574cccfdb94" FOREIGN KEY (client_id) REFERENCES public."CLIENT"(client_id);


--
-- TOC entry 4168 (class 2606 OID 18537)
-- Name: SALE_PRODUCTS FK_e1c38a48fa5c6a36bff7bd114d2; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SALE_PRODUCTS"
    ADD CONSTRAINT "FK_e1c38a48fa5c6a36bff7bd114d2" FOREIGN KEY (sale_id) REFERENCES public."SALES"(sale_id);


--
-- TOC entry 4169 (class 2606 OID 19257)
-- Name: FINANCING_CONFIG_PRODUCTS fk_financing_config_products_config; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."FINANCING_CONFIG_PRODUCTS"
    ADD CONSTRAINT fk_financing_config_products_config FOREIGN KEY (financing_config_id) REFERENCES public."FINANCING_CONFIGURATIONS"(financing_config_id) ON DELETE CASCADE;


--
-- TOC entry 4170 (class 2606 OID 19262)
-- Name: FINANCING_CONFIG_PRODUCTS fk_financing_config_products_product; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."FINANCING_CONFIG_PRODUCTS"
    ADD CONSTRAINT fk_financing_config_products_product FOREIGN KEY (product_id) REFERENCES public."PRODUCTS"(product_id) ON DELETE CASCADE;


--
-- TOC entry 4172 (class 2606 OID 19292)
-- Name: FINANCING_PLAN_PRODUCTS fk_financing_plan_products_plan; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."FINANCING_PLAN_PRODUCTS"
    ADD CONSTRAINT fk_financing_plan_products_plan FOREIGN KEY (financing_plan_id) REFERENCES public."FINANCING_PLANS"(financing_plan_id) ON DELETE CASCADE;


--
-- TOC entry 4173 (class 2606 OID 19297)
-- Name: FINANCING_PLAN_PRODUCTS fk_financing_plan_products_product; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."FINANCING_PLAN_PRODUCTS"
    ADD CONSTRAINT fk_financing_plan_products_product FOREIGN KEY (product_id) REFERENCES public."PRODUCTS"(product_id) ON DELETE CASCADE;


--
-- TOC entry 4171 (class 2606 OID 19279)
-- Name: FINANCING_PLANS fk_financing_plans_financing; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."FINANCING_PLANS"
    ADD CONSTRAINT fk_financing_plans_financing FOREIGN KEY (financing_config_id) REFERENCES public."FINANCING_CONFIGURATIONS"(financing_config_id) ON DELETE RESTRICT;


--
-- TOC entry 4175 (class 2606 OID 19334)
-- Name: PROMOTION_PRODUCTS fk_promotion_products_product; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."PROMOTION_PRODUCTS"
    ADD CONSTRAINT fk_promotion_products_product FOREIGN KEY (product_id) REFERENCES public."PRODUCTS"(product_id) ON DELETE CASCADE;


--
-- TOC entry 4176 (class 2606 OID 19329)
-- Name: PROMOTION_PRODUCTS fk_promotion_products_promotion; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."PROMOTION_PRODUCTS"
    ADD CONSTRAINT fk_promotion_products_promotion FOREIGN KEY (promotion_id) REFERENCES public."PROMOTIONS"(promotion_id) ON DELETE CASCADE;


--
-- TOC entry 4174 (class 2606 OID 19315)
-- Name: PROMOTIONS fk_promotions_plan; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."PROMOTIONS"
    ADD CONSTRAINT fk_promotions_plan FOREIGN KEY (financing_plan_id) REFERENCES public."FINANCING_PLANS"(financing_plan_id) ON DELETE RESTRICT;


--
-- TOC entry 4165 (class 2606 OID 19342)
-- Name: SALES fk_sales_financing_plan; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SALES"
    ADD CONSTRAINT fk_sales_financing_plan FOREIGN KEY (financing_plan_id) REFERENCES public."FINANCING_PLANS"(financing_plan_id) ON DELETE RESTRICT;


--
-- TOC entry 4166 (class 2606 OID 19347)
-- Name: SALES fk_sales_promotion; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public."SALES"
    ADD CONSTRAINT fk_sales_promotion FOREIGN KEY (promotion_id) REFERENCES public."PROMOTIONS"(promotion_id) ON DELETE RESTRICT;


--
-- TOC entry 4331 (class 0 OID 0)
-- Dependencies: 17
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: postgres
--

REVOKE USAGE ON SCHEMA public FROM PUBLIC;



--
--


