import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client.js';
import type {
  OrderGetPayload,
  OrderWhereInput,
} from '../../generated/prisma/models.js';
import type { OrderStatus } from '../../generated/prisma/enums.js';
import type { CreateOrderInput } from '../../orders/dto/create-order.schema.js';
import { OrdersService } from '../../orders/orders.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DAY_MS, startOfYangonDay } from '../yangon-time.js';
import type {
  ListAdminOrdersQuery,
  OrderDateRange,
} from './dto/list-orders.query.js';
import type { UpdateOrderStatusInput } from './dto/update-status.schema.js';

/**
 * Preset widths in days, mirroring `apps/admin/src/lib/orders.ts`: `1` means
 * today only, and `null` means no lower bound.
 */
const RANGE_DAYS: Record<OrderDateRange, number | null> = {
  today: 1,
  '7d': 7,
  '30d': 30,
  all: null,
};

/** Lower bound for a preset, or `null` for "All time". */
function rangeStart(range: OrderDateRange, now: Date): Date | null {
  const days = RANGE_DAYS[range];

  if (days === null) return null;

  return new Date(startOfYangonDay(now).getTime() - (days - 1) * DAY_MS);
}

/**
 * Row shape for the orders table. `itemCount` is summed from the order lines
 * rather than taken from `_count`, which counts lines, not units.
 */
const ORDER_SUMMARY_SELECT = {
  id: true,
  code: true,
  customerName: true,
  customerPhone: true,
  totalMmk: true,
  status: true,
  createdAt: true,
  channel: { select: { slug: true } },
  items: { select: { quantity: true } },
} as const;

const ORDER_DETAIL_INCLUDE = {
  channel: { select: { slug: true } },
  items: {
    orderBy: { id: 'asc' },
    select: {
      id: true,
      quantity: true,
      unitPriceMmk: true,
      size: true,
      product: {
        select: {
          id: true,
          slug: true,
          nameMy: true,
          nameEn: true,
          images: {
            select: { url: true },
            orderBy: { sortOrder: 'asc' },
            take: 1,
          },
        },
      },
    },
  },
} as const;

/**
 * Statuses that hold their units against inventory. Confirming an order takes
 * the units out of stock and they stay out through delivery; moving back to NEW
 * or on to CANCELLED returns them. Stock follows the *transition*, not the
 * absolute status, so `CONFIRMED → DELIVERED` leaves it alone and replaying the
 * same status is a no-op.
 */
const STOCK_HELD_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'CONFIRMED',
  'DELIVERED',
]);

function holdsStock(status: OrderStatus) {
  return STOCK_HELD_STATUSES.has(status);
}

/** Units per product, summed across sizes — stock is tracked per product. */
function unitsByProduct(
  items: readonly { productId: string; quantity: number }[],
) {
  const units = new Map<string, number>();

  for (const item of items) {
    units.set(item.productId, (units.get(item.productId) ?? 0) + item.quantity);
  }

  return units;
}

type OrderSummaryRow = OrderGetPayload<{ select: typeof ORDER_SUMMARY_SELECT }>;

type OrderDetailRow = OrderGetPayload<{ include: typeof ORDER_DETAIL_INCLUDE }>;

function itemCount(items: readonly { quantity: number }[]) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

function toSummary(row: OrderSummaryRow) {
  return {
    id: row.id,
    code: row.code,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    itemCount: itemCount(row.items),
    totalMmk: row.totalMmk,
    /** A slug, so a row stays the admin screen's `OrderSummary`. */
    channel: row.channel.slug,
    status: row.status,
    /** ISO 8601; the admin renders every timestamp in Asia/Yangon. */
    createdAt: row.createdAt.toISOString(),
  };
}

function toDetail(row: OrderDetailRow, priorOrderCount: number) {
  return {
    ...toSummary(row),
    updatedAt: row.updatedAt.toISOString(),
    note: row.note,
    /** Orders this phone number placed before this one. */
    priorOrderCount,
    items: row.items.map((item) => ({
      id: item.id,
      productId: item.product.id,
      slug: item.product.slug,
      nameMy: item.product.nameMy,
      nameEn: item.product.nameEn,
      /** The product's MAIN photo URL, or null when it has none. */
      imageUrl: item.product.images[0]?.url ?? null,
      size: item.size,
      quantity: item.quantity,
      unitPriceMmk: item.unitPriceMmk,
      lineTotalMmk: item.quantity * item.unitPriceMmk,
    })),
  };
}

/**
 * Every facet except status. The status pills count against this set, so their
 * numbers do not collapse to the selected status once one is chosen.
 */
function toFilters(query: ListAdminOrdersQuery, now: Date): OrderWhereInput {
  const where: OrderWhereInput = {};

  if (query.channel) {
    where.channel = { slug: query.channel };
  }

  const since = rangeStart(query.range, now);
  if (since) {
    where.createdAt = { gte: since };
  }

  if (query.q) {
    // One box searches the code, the customer and the phone. Phones are stored
    // with spaces, so a server-side `contains` only matches what was typed.
    where.OR = [
      { code: { contains: query.q, mode: 'insensitive' } },
      { customerName: { contains: query.q, mode: 'insensitive' } },
      { customerPhone: { contains: query.q, mode: 'insensitive' } },
    ];
  }

  return where;
}

@Injectable()
export class AdminOrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
  ) {}

  /**
   * Manual orders taken over chat. Creation is the storefront's path — the
   * prices are read from the database there too — so this reuses
   * `OrdersService.create` and answers with the detail the screen opens.
   */
  async create(input: CreateOrderInput) {
    const created = await this.orders.create(input);

    return this.findByCode(created.code);
  }

  async list(query: ListAdminOrdersQuery) {
    const now = new Date();
    const filters = toFilters(query, now);
    const where: OrderWhereInput = query.status
      ? { ...filters, status: query.status }
      : filters;

    // One query per status is what powers the filter pills; each is indexed and
    // the whole set runs in a single transaction with the page itself.
    const [rows, total, newCount, confirmedCount, deliveredCount, cancelled] =
      await this.prisma.$transaction([
        this.prisma.order.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: query.offset,
          take: query.limit,
          select: ORDER_SUMMARY_SELECT,
        }),
        this.prisma.order.count({ where }),
        this.prisma.order.count({ where: { ...filters, status: 'NEW' } }),
        this.prisma.order.count({
          where: { ...filters, status: 'CONFIRMED' },
        }),
        this.prisma.order.count({
          where: { ...filters, status: 'DELIVERED' },
        }),
        this.prisma.order.count({
          where: { ...filters, status: 'CANCELLED' },
        }),
      ]);

    return {
      items: rows.map(toSummary),
      total,
      limit: query.limit,
      offset: query.offset,
      counts: {
        NEW: newCount,
        CONFIRMED: confirmedCount,
        DELIVERED: deliveredCount,
        CANCELLED: cancelled,
      } satisfies Record<OrderStatus, number>,
    };
  }

  async findByCode(code: string) {
    const order = await this.prisma.order.findUnique({
      where: { code },
      include: ORDER_DETAIL_INCLUDE,
    });

    if (!order) {
      throw new NotFoundException(`Order "${code}" was not found`);
    }

    const priorOrderCount = await this.prisma.order.count({
      where: {
        customerPhone: order.customerPhone,
        createdAt: { lt: order.createdAt },
      },
    });

    return toDetail(order, priorOrderCount);
  }

  async updateStatus(code: string, input: UpdateOrderStatusInput) {
    // Status and stock move together or not at all: a partial write would leave
    // the two disagreeing about whether the order's units are sold.
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { code },
        select: {
          id: true,
          status: true,
          items: { select: { productId: true, quantity: true } },
        },
      });

      if (!existing) {
        throw new NotFoundException(`Order "${code}" was not found`);
      }

      // Replaying the current status must not move stock twice (e.g. the undo
      // banner patching CONFIRMED back when it is already CONFIRMED).
      if (existing.status !== input.status) {
        const units = unitsByProduct(existing.items);

        if (holdsStock(input.status) && !holdsStock(existing.status)) {
          await this.takeStock(tx, units);
        } else if (!holdsStock(input.status) && holdsStock(existing.status)) {
          await this.returnStock(tx, units);
        }

        // Any status is accepted: staff correct data by hand too, and the admin
        // screen already limits the offered transitions to the happy path + cancel.
        await tx.order.update({
          where: { id: existing.id },
          data: { status: input.status },
        });
      }
    });

    return this.findByCode(code);
  }

  /**
   * Takes the ordered units out of stock. Each decrement is conditional on the
   * stock still being there, so two confirmations racing for the last unit
   * cannot both succeed — the loser throws, rolling the whole transaction back.
   */
  private async takeStock(
    tx: Prisma.TransactionClient,
    units: ReadonlyMap<string, number>,
  ) {
    const products = await tx.product.findMany({
      where: { id: { in: [...units.keys()] } },
      select: { id: true, nameEn: true, stock: true },
    });
    const byId = new Map(products.map((product) => [product.id, product]));

    for (const [productId, quantity] of units) {
      const { count } = await tx.product.updateMany({
        where: { id: productId, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });

      if (count === 0) {
        const name = byId.get(productId)?.nameEn ?? productId;
        const available = byId.get(productId)?.stock ?? 0;

        throw new ConflictException(
          `Not enough stock for ${name}: need ${quantity}, have ${available}.`,
        );
      }
    }
  }

  /** Puts the units back — used by cancelling and by undoing a confirmation. */
  private async returnStock(
    tx: Prisma.TransactionClient,
    units: ReadonlyMap<string, number>,
  ) {
    for (const [productId, quantity] of units) {
      await tx.product.updateMany({
        where: { id: productId },
        data: { stock: { increment: quantity } },
      });
    }
  }
}
