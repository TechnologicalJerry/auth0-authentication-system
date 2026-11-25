import { Injectable } from '@nestjs/common';
import { prisma } from '../../database/prisma.client.js';
import type {
  ApplicationUserRecord,
  CurrentUserContext,
  UserQueryFilter,
  PaginatedResult,
} from './users.types.js';

@Injectable()
export class UsersRepository {
  async findById(id: string): Promise<ApplicationUserRecord | null> {
    return (await prisma.applicationUser.findUnique({
      where: { id },
    })) as ApplicationUserRecord | null;
  }

  async findByAuth0UserId(auth0UserId: string): Promise<ApplicationUserRecord | null> {
    return (await prisma.applicationUser.findUnique({
      where: { auth0UserId },
    })) as ApplicationUserRecord | null;
  }

  async findByEmail(email: string): Promise<ApplicationUserRecord | null> {
    return (await prisma.applicationUser.findUnique({
      where: { email },
    })) as ApplicationUserRecord | null;
  }

  async getUserContext(auth0UserId: string): Promise<CurrentUserContext | null> {
    const user = await prisma.applicationUser.findUnique({
      where: { auth0UserId },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      return null;
    }

    const roles: string[] = [];
    const permissionsSet = new Set<string>();

    for (const ur of user.userRoles) {
      if (ur.role.isActive) {
        roles.push(ur.role.name);
        for (const rp of ur.role.rolePermissions) {
          permissionsSet.add(rp.permission.name);
        }
      }
    }

    return {
      id: user.id,
      auth0UserId: user.auth0UserId,
      email: user.email,
      emailVerified: user.emailVerified,
      firstName: user.firstName,
      lastName: user.lastName,
      displayName: user.displayName,
      profilePicture: user.profilePicture,
      isActive: user.isActive,
      isBlocked: user.isBlocked,
      roles,
      permissions: Array.from(permissionsSet),
    };
  }

  async upsertFromAuth0(data: {
    auth0UserId: string;
    email: string;
    emailVerified?: boolean;
    firstName?: string;
    lastName?: string;
    displayName?: string;
    profilePicture?: string;
  }): Promise<ApplicationUserRecord> {
    return (await prisma.applicationUser.upsert({
      where: { auth0UserId: data.auth0UserId },
      update: {
        email: data.email,
        emailVerified: data.emailVerified ?? false,
        ...(data.firstName !== undefined && { firstName: data.firstName }),
        ...(data.lastName !== undefined && { lastName: data.lastName }),
        ...(data.displayName !== undefined && { displayName: data.displayName }),
        ...(data.profilePicture !== undefined && { profilePicture: data.profilePicture }),
      },
      create: {
        auth0UserId: data.auth0UserId,
        email: data.email,
        emailVerified: data.emailVerified ?? false,
        firstName: data.firstName ?? null,
        lastName: data.lastName ?? null,
        displayName: data.displayName ?? null,
        profilePicture: data.profilePicture ?? null,
      },
    })) as ApplicationUserRecord;
  }

  async update(id: string, data: Partial<ApplicationUserRecord>): Promise<ApplicationUserRecord> {
    return (await prisma.applicationUser.update({
      where: { id },
      data,
    })) as ApplicationUserRecord;
  }

  async updateLastLogin(auth0UserId: string): Promise<void> {
    await prisma.applicationUser
      .update({
        where: { auth0UserId },
        data: { lastLoginAt: new Date() },
      })
      .catch(() => {});
  }

  async findMany(filter: UserQueryFilter): Promise<PaginatedResult<ApplicationUserRecord>> {
    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (filter.search) {
      where.OR = [
        { email: { contains: filter.search, mode: 'insensitive' } },
        { firstName: { contains: filter.search, mode: 'insensitive' } },
        { lastName: { contains: filter.search, mode: 'insensitive' } },
        { displayName: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    if (filter.isActive !== undefined) {
      where.isActive = filter.isActive;
    }

    if (filter.isBlocked !== undefined) {
      where.isBlocked = filter.isBlocked;
    }

    if (filter.role) {
      where.userRoles = {
        some: {
          role: {
            name: filter.role,
          },
        },
      };
    }

    const [total, data] = await Promise.all([
      prisma.applicationUser.count({ where }),
      prisma.applicationUser.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      data: data as ApplicationUserRecord[],
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async count(): Promise<number> {
    return prisma.applicationUser.count();
  }

  async countActive(): Promise<number> {
    return prisma.applicationUser.count({ where: { isActive: true, isBlocked: false } });
  }

  async countBlocked(): Promise<number> {
    return prisma.applicationUser.count({ where: { isBlocked: true } });
  }

  async countInactive(): Promise<number> {
    return prisma.applicationUser.count({ where: { isActive: false } });
  }
}

export const usersRepository = new UsersRepository();
