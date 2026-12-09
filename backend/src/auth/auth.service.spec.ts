import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { Role } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const users = { findByEmail: jest.fn(), create: jest.fn() };
  const jwt = { sign: jest.fn() };
  let service: AuthService;
  let passwordHash: string;

  beforeAll(async () => {
    // A low cost keeps the tests fast; the real service uses 10
    passwordHash = await bcrypt.hash('Password123', 4);
  });

  beforeEach(async () => {
    jest.resetAllMocks();
    jwt.sign.mockReturnValue('signed-token');

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: users },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  const storedUser = (overrides: object = {}) => ({
    id: 'u1',
    name: 'Ali',
    email: 'ali@test.com',
    role: Role.USER,
    isActive: true,
    passwordHash,
    ...overrides,
  });

  describe('register', () => {
    const dto = { name: 'Sara', email: 'sara@test.com', password: 'Password123' };

    beforeEach(() => {
      users.findByEmail.mockResolvedValue(null);
      users.create.mockImplementation(async (data: object) => ({
        id: 'u2',
        role: Role.USER,
        isActive: true,
        ...data,
      }));
    });

    it('stores a bcrypt hash and never the plain password', async () => {
      await service.register(dto);

      const saved = users.create.mock.calls[0][0];
      expect(saved.passwordHash).not.toBe(dto.password);
      expect(await bcrypt.compare(dto.password, saved.passwordHash)).toBe(true);
    });

    it('does not let the caller choose a role', async () => {
      await service.register({ ...dto, role: Role.SUPER_ADMIN } as typeof dto);

      const saved = users.create.mock.calls[0][0];
      expect(saved).not.toHaveProperty('role');
    });

    it('returns a token and the new user', async () => {
      const result = await service.register(dto);

      expect(result.accessToken).toBe('signed-token');
      expect(result.user.email).toBe('sara@test.com');
    });

    it('signs the token with the id, email and role', async () => {
      await service.register(dto);

      expect(jwt.sign).toHaveBeenCalledWith({
        sub: 'u2',
        email: 'sara@test.com',
        role: Role.USER,
      });
    });

    it('rejects an email that is already registered', async () => {
      users.findByEmail.mockResolvedValue(storedUser());

      await expect(service.register(dto)).rejects.toThrow(ConflictException);
      expect(users.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('returns a token for the right email and password', async () => {
      users.findByEmail.mockResolvedValue(storedUser());

      const result = await service.login({
        email: 'ali@test.com',
        password: 'Password123',
      });

      expect(result.accessToken).toBe('signed-token');
      expect(result.user.email).toBe('ali@test.com');
      expect(jwt.sign).toHaveBeenCalledWith({
        sub: 'u1',
        email: 'ali@test.com',
        role: Role.USER,
      });
    });

    it('rejects an unknown email', async () => {
      users.findByEmail.mockResolvedValue(null);

      const attempt = service.login({ email: 'nobody@test.com', password: 'Password123' });

      await expect(attempt).rejects.toThrow(UnauthorizedException);
      await expect(attempt).rejects.toThrow('Invalid email or password');
    });

    it('rejects a wrong password with the same message as an unknown email', async () => {
      users.findByEmail.mockResolvedValue(storedUser());

      const attempt = service.login({ email: 'ali@test.com', password: 'WrongPass1' });

      await expect(attempt).rejects.toThrow(UnauthorizedException);
      await expect(attempt).rejects.toThrow('Invalid email or password');
      expect(jwt.sign).not.toHaveBeenCalled();
    });

    it('rejects a deactivated account that has the right password', async () => {
      users.findByEmail.mockResolvedValue(storedUser({ isActive: false }));

      const attempt = service.login({ email: 'ali@test.com', password: 'Password123' });

      await expect(attempt).rejects.toThrow(UnauthorizedException);
      await expect(attempt).rejects.toThrow('This account has been deactivated');
      expect(jwt.sign).not.toHaveBeenCalled();
    });

    it('does not reveal a deactivated account when the password is wrong', async () => {
      users.findByEmail.mockResolvedValue(storedUser({ isActive: false }));

      const attempt = service.login({ email: 'ali@test.com', password: 'WrongPass1' });

      await expect(attempt).rejects.toThrow('Invalid email or password');
    });
  });
});