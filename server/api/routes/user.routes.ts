import { FastifyInstance } from 'fastify';
import { PrismaClient, Prisma, ListingStatus } from '@prisma/client';
import {
  createUserSchema,
  updateUserSchema,
  userQuerySchema,
  userListingsQuerySchema,
  CreateUserParams,
  UpdateUserParams,
  UserQueryParams,
  UserListingsQueryParams,
} from '../schemas/user.schema';
import { verifyAuth0Token } from '../../middleware/auth';
import { RewardService } from '../../services/reward.service';
import { sendErrorResponse } from '../http-errors';

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient;
  }
}

const userSelect = {
  id: true,
  userId: true,
  username: true,
  email: true,
  phone: true,
  fullName: true,
  avatar: true,
  createdAt: true,
  lastLogin: true,
  rewardPoints: true,
  listingLimit: true,
} as const;

export async function userRoutes(fastify: FastifyInstance) {
  const rewardService = new RewardService(fastify.prisma);

  // Create user
  fastify.post('/', {
    schema: {
      body: createUserSchema,
    },
    handler: async (request, reply) => {
      const data = request.body as CreateUserParams;

      try {
        await verifyAuth0Token(request, reply);
        if (reply.sent || !request.user?.sub) {
          return;
        }

        const authUserId = request.user.sub;

        // Check if user exists
        const existingUser = await fastify.prisma.user.findUnique({
          where: { userId: authUserId },
        });

        if (existingUser) {
          // Update lastLogin and sync profile data from Auth0 for existing user
          const updateData: Prisma.userUpdateInput = {
            lastLogin: new Date(),
          };

          // Update email if provided
          if (data.email && !existingUser.email) {
            updateData.email = data.email;
          }

          // Sync fullName from Auth0 if it's provided and the local one is missing or we want to keep it updated
          // Usually, if Auth0 has a name and we don't, we should update it.
          if (data.fullName && !existingUser.fullName) {
            updateData.fullName = data.fullName;
          }

          // Sync avatar
          if (data.avatar && !existingUser.avatar) {
            updateData.avatar = data.avatar;
          }

          const user = await fastify.prisma.user.update({
            where: { userId: authUserId },
            data: updateData,
            select: userSelect,
          });

          await rewardService.maybeGrantDailyLoginReward({
            id: user.id,
            userId: user.userId,
          });

          return reply.status(200).send(user);
        }

        // Create new user with current timestamp
        const user = await fastify.prisma.user.create({
          data: {
            ...data,
            userId: authUserId,
            createdAt: new Date(),
            lastLogin: new Date(),
          },
          select: userSelect,
        });

        await rewardService.maybeGrantDailyLoginReward({
          id: user.id,
          userId: user.userId,
        });

        await rewardService.maybeGrantProfileCompletionReward(user);

        return reply.status(201).send(user);
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
          if (error.code === 'P2002') {
            return sendErrorResponse(reply, 400, 'Username, email or phone already registered');
          }
        }
        throw error;
      }
    },
  });

  // Get all users with pagination and search
  fastify.get('/', {
    schema: {
      querystring: userQuerySchema,
    },
    handler: async (request, reply) => {
      const { page = 1, limit = 10, search } = request.query as UserQueryParams;

      const where: Prisma.userWhereInput = search
        ? {
            OR: [
              { username: { contains: search, mode: Prisma.QueryMode.insensitive } },
              { fullName: { contains: search, mode: Prisma.QueryMode.insensitive } },
              { email: { contains: search, mode: Prisma.QueryMode.insensitive } },
            ],
          }
        : {};

      const skip = (page - 1) * limit;
      const total = await fastify.prisma.user.count({ where });

      const users = await fastify.prisma.user.findMany({
        where,
        select: userSelect,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      });

      return reply.send({
        data: users,
        meta: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      });
    },
  });

  // Get user by ID
  fastify.get('/:id', {
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const userId = parseInt(id, 10);

      if (isNaN(userId)) {
        return sendErrorResponse(reply, 400, 'Invalid user ID');
      }

      const user = await fastify.prisma.user.findFirst({
        where: { id: userId },
        select: userSelect,
      });

      if (!user) {
        return sendErrorResponse(reply, 404, 'User not found');
      }

      return reply.send(user);
    },
  });

  // Update user
  fastify.patch('/:id', {
    schema: {
      body: updateUserSchema,
    },
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const updates = request.body as UpdateUserParams;

      try {
        await verifyAuth0Token(request, reply);
        if (reply.sent || !request.user?.sub) {
          return;
        }

        if (request.user.sub !== id) {
          return sendErrorResponse(
            reply,
            403,
            'Access denied. You can only update your own profile.',
          );
        }

        const user = await fastify.prisma.user.update({
          where: { userId: id },
          data: updates,
          select: userSelect,
        });

        await rewardService.maybeGrantProfileCompletionReward(user);

        return reply.send(user);
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
          if (error.code === 'P2002') {
            return sendErrorResponse(reply, 400, 'Username, email or phone already registered');
          }
          if (error.code === 'P2025') {
            return sendErrorResponse(reply, 404, 'User not found');
          }
        }
        throw error;
      }
    },
  });

  // Delete user
  fastify.delete('/:id', {
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };

      try {
        await verifyAuth0Token(request, reply);
        if (reply.sent || !request.user?.sub) {
          return;
        }

        if (request.user.sub !== id) {
          return sendErrorResponse(
            reply,
            403,
            'Access denied. You can only delete your own profile.',
          );
        }

        await fastify.prisma.user.delete({
          where: { userId: id },
        });

        return reply.status(204).send();
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
          if (error.code === 'P2025') {
            return sendErrorResponse(reply, 404, 'User not found');
          }
        }
        throw error;
      }
    },
  });

  // Get user listings
  fastify.get('/:id/listings', {
    schema: {
      querystring: userListingsQuerySchema,
    },
    handler: async (request, reply) => {
      const { id } = request.params as { id: string };
      const { page = 1, limit = 10, status } = request.query as UserListingsQueryParams;

      await verifyAuth0Token(request, reply);
      if (reply.sent || !request.user?.sub) {
        return;
      }

      if (request.user.sub !== id) {
        return sendErrorResponse(reply, 403, 'Access denied. You can only view your own listings.');
      }

      const user = await fastify.prisma.user.findUnique({
        where: { userId: id },
        select: { id: true },
      });

      if (!user) {
        return sendErrorResponse(reply, 404, 'User not found');
      }

      const where: Prisma.listingWhereInput = {
        userId: user.id,
        ...(status && { status: status as ListingStatus }),
      };

      const skip = (page - 1) * limit;
      const total = await fastify.prisma.listing.count({ where });

      const listings = await fastify.prisma.listing.findMany({
        where,
        include: {
          category: true,
          location: true,
          images: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      });

      return reply.send({
        data: listings,
        meta: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      });
    },
  });
}
