import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import type { CreateOrderInput } from '../../orders/dto/create-order.schema.js';
import type { OrdersService } from '../../orders/orders.service.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { AdminOrdersService } from './admin-orders.service.js';

function createPrismaMock() {
  const prisma = {
    order: {
      findUnique: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
    },
    product: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  // Run the interactive-transaction callback against the same mock, so
  // assertions see the calls the service makes inside `tx`.
  prisma.$transaction.mockImplementation(
    (callback: (tx: typeof prisma) => Promise<unknown>) => callback(prisma),
  );

  return prisma;
}

function createOrdersMock() {
  return { create: vi.fn() };
}

function createService(
  prisma: ReturnType<typeof createPrismaMock>,
  orders: ReturnType<typeof createOrdersMock>,
) {
  return new AdminOrdersService(
    prisma as unknown as PrismaService,
    orders as unknown as OrdersService,
  );
}

const input: CreateOrderInput = {
  customerName: 'Ma Thida',
  customerPhone: '09400000001',
  channel: 'messenger',
  note: undefined,
  items: [{ productId: 'p1', quantity: 2, size: 'M' }],
};

const detailRow = {
  id: 'o1',
  code: 'YP-2026-0001',
  customerName: 'Ma Thida',
  customerPhone: '09400000001',
  totalMmk: 90000,
  status: 'NEW' as const,
  note: null,
  createdAt: new Date('2026-02-01T00:00:00.000Z'),
  updatedAt: new Date('2026-02-01T00:00:00.000Z'),
  channel: { slug: 'messenger' },
  items: [
    {
      id: 'i1',
      quantity: 2,
      unitPriceMmk: 45000,
      size: 'M' as const,
      product: {
        id: 'p1',
        slug: 'dress',
        nameMy: 'ဂါဝန်',
        nameEn: 'Dress',
        images: [{ url: 'https://cdn.example/dress.jpg' }],
      },
    },
  ],
};

describe('AdminOrdersService', () => {
  describe('create', () => {
    it('records the order through the shared pricing path', async () => {
      const prisma = createPrismaMock();
      const orders = createOrdersMock();
      orders.create.mockResolvedValue({ code: 'YP-2026-0001' });
      prisma.order.findUnique.mockResolvedValue(detailRow);
      prisma.order.count.mockResolvedValue(0);

      const created = await createService(prisma, orders).create(input);

      expect(orders.create).toHaveBeenCalledWith(input);
      expect(created).toMatchObject({
        code: 'YP-2026-0001',
        itemCount: 2,
        totalMmk: 90000,
      });
      expect(created.items[0]).toMatchObject({
        imageUrl: 'https://cdn.example/dress.jpg',
      });
    });

    it('surfaces the service rejection instead of a fresh order', async () => {
      const prisma = createPrismaMock();
      const orders = createOrdersMock();
      orders.create.mockRejectedValue(
        new BadRequestException('One or more products are unavailable'),
      );

      await expect(
        createService(prisma, orders).create(input),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.order.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    /** Wires the transaction read and the `findByCode` read that follows it. */
    function mockOrder(
      prisma: ReturnType<typeof createPrismaMock>,
      status: 'NEW' | 'CONFIRMED' | 'DELIVERED' | 'CANCELLED',
      items: { productId: string; quantity: number }[],
    ) {
      prisma.order.findUnique
        .mockResolvedValueOnce({ id: 'o1', status, items })
        .mockResolvedValueOnce(detailRow);
      prisma.order.count.mockResolvedValue(0);
    }

    it('takes the ordered units out of stock when an order is confirmed', async () => {
      const prisma = createPrismaMock();
      const orders = createOrdersMock();
      mockOrder(prisma, 'NEW', [
        { productId: 'p1', quantity: 2 },
        { productId: 'p1', quantity: 1 },
        { productId: 'p2', quantity: 1 },
      ]);
      prisma.product.findMany.mockResolvedValue([
        { id: 'p1', nameEn: 'Dress', stock: 10 },
        { id: 'p2', nameEn: 'Bag', stock: 4 },
      ]);
      prisma.product.updateMany.mockResolvedValue({ count: 1 });

      await createService(prisma, orders).updateStatus('YP-2026-0001', {
        status: 'CONFIRMED',
      });

      // Two lines of p1 are summed into one decrement.
      expect(prisma.product.updateMany).toHaveBeenCalledWith({
        where: { id: 'p1', stock: { gte: 3 } },
        data: { stock: { decrement: 3 } },
      });
      expect(prisma.product.updateMany).toHaveBeenCalledWith({
        where: { id: 'p2', stock: { gte: 1 } },
        data: { stock: { decrement: 1 } },
      });
      expect(prisma.order.update).toHaveBeenCalledWith({
        where: { id: 'o1' },
        data: { status: 'CONFIRMED' },
      });
    });

    it('leaves stock alone when a confirmed order is delivered', async () => {
      const prisma = createPrismaMock();
      const orders = createOrdersMock();
      mockOrder(prisma, 'CONFIRMED', [{ productId: 'p1', quantity: 2 }]);

      await createService(prisma, orders).updateStatus('YP-2026-0001', {
        status: 'DELIVERED',
      });

      expect(prisma.product.updateMany).not.toHaveBeenCalled();
      expect(prisma.order.update).toHaveBeenCalledWith({
        where: { id: 'o1' },
        data: { status: 'DELIVERED' },
      });
    });

    it('returns the units when a confirmation is undone back to NEW', async () => {
      const prisma = createPrismaMock();
      const orders = createOrdersMock();
      mockOrder(prisma, 'CONFIRMED', [{ productId: 'p1', quantity: 2 }]);
      prisma.product.updateMany.mockResolvedValue({ count: 1 });

      await createService(prisma, orders).updateStatus('YP-2026-0001', {
        status: 'NEW',
      });

      expect(prisma.product.updateMany).toHaveBeenCalledWith({
        where: { id: 'p1' },
        data: { stock: { increment: 2 } },
      });
      expect(prisma.order.update).toHaveBeenCalledWith({
        where: { id: 'o1' },
        data: { status: 'NEW' },
      });
    });

    it('returns the units when a confirmed order is cancelled', async () => {
      const prisma = createPrismaMock();
      const orders = createOrdersMock();
      mockOrder(prisma, 'CONFIRMED', [{ productId: 'p1', quantity: 3 }]);
      prisma.product.updateMany.mockResolvedValue({ count: 1 });

      await createService(prisma, orders).updateStatus('YP-2026-0001', {
        status: 'CANCELLED',
      });

      expect(prisma.product.updateMany).toHaveBeenCalledWith({
        where: { id: 'p1' },
        data: { stock: { increment: 3 } },
      });
    });

    it('refuses to confirm when stock is short, leaving the order unchanged', async () => {
      const prisma = createPrismaMock();
      const orders = createOrdersMock();
      mockOrder(prisma, 'NEW', [{ productId: 'p1', quantity: 5 }]);
      prisma.product.findMany.mockResolvedValue([
        { id: 'p1', nameEn: 'Dress', stock: 2 },
      ]);
      prisma.product.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        createService(prisma, orders).updateStatus('YP-2026-0001', {
          status: 'CONFIRMED',
        }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(prisma.order.update).not.toHaveBeenCalled();
      // The transaction threw, so `findByCode` never ran.
      expect(prisma.order.findUnique).toHaveBeenCalledTimes(1);
    });

    it('does nothing when the status is unchanged', async () => {
      const prisma = createPrismaMock();
      const orders = createOrdersMock();
      mockOrder(prisma, 'CONFIRMED', [{ productId: 'p1', quantity: 2 }]);

      await createService(prisma, orders).updateStatus('YP-2026-0001', {
        status: 'CONFIRMED',
      });

      expect(prisma.product.updateMany).not.toHaveBeenCalled();
      expect(prisma.order.update).not.toHaveBeenCalled();
    });

    it('throws NotFoundException for unknown codes', async () => {
      const prisma = createPrismaMock();
      const orders = createOrdersMock();
      prisma.order.findUnique.mockResolvedValue(null);

      await expect(
        createService(prisma, orders).updateStatus('YP-9999-0001', {
          status: 'CONFIRMED',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.order.update).not.toHaveBeenCalled();
    });
  });
});
