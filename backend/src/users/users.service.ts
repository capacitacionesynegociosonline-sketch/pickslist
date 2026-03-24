import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { User, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { UsersRepository } from './repositories/users.repository';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  findAll() {
    return this.usersRepository.findAll();
  }

  findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findByEmail(email);
  }

  create(email: string, password: string, role: UserRole = UserRole.USER): Promise<User> {
    return this.usersRepository.create({ email, password, role });
  }

  async createWithHash(
    email: string,
    password: string,
    role: UserRole = UserRole.USER,
  ): Promise<Omit<User, 'password'>> {
    const existing = await this.usersRepository.findByEmail(email);
    if (existing) throw new ConflictException('El correo ya está registrado');
    const hash = await bcrypt.hash(password, 10);
    const { password: _, ...safeUser } = await this.usersRepository.create({
      email,
      password: hash,
      role,
    });
    return safeUser;
  }

  updateRole(id: number, role: UserRole) {
    return this.usersRepository.updateRole(id, role);
  }

  toggleActive(id: number, isActive: boolean) {
    return this.usersRepository.toggleActive(id, isActive);
  }

  async deleteById(id: number) {
    const existing = await this.usersRepository.findByEmail(
      (await this.usersRepository.findAll()).find((u) => u.id === id)?.email ?? '',
    );
    if (!existing) throw new NotFoundException('Usuario no encontrado');
    return this.usersRepository.deleteById(id);
  }

  /** Resets the user’s password. Returns the plain-text temp password for the admin to share. */
  async resetPassword(id: number): Promise<{ tempPassword: string }> {
    const tempPassword = crypto.randomBytes(8).toString('hex');
    const hash = await bcrypt.hash(tempPassword, 10);
    await this.usersRepository.resetPassword(id, hash);
    return { tempPassword };
  }
}
