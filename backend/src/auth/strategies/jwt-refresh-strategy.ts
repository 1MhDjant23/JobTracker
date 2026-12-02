import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthService } from '../auth.service';
import { UnauthorizedException, Injectable } from '@nestjs/common';
import bcrypt from 'bcrypt';
import { RefreshStrategyResult } from '../auth.types';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(
    private readonly confgService: ConfigService,
    private readonly authService: AuthService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request): string | null => {
          const cookies = req?.cookies as Record<string, unknown> | undefined;
          const token = cookies?.refreshToken;
          return typeof token === 'string' ? token : null;
        },
      ]),
      secretOrKey: confgService.getOrThrow<string>('REFRESH_SECRET'),
      ignoreExpiration: false,
      passReqToCallback: true,
    });
  }
  async validate(
    req: Request,
    payload: { sub: string; type: string },
  ): Promise<RefreshStrategyResult> {
    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid token type');
    }
    const cookies = req.cookies as Record<string, unknown> | undefined;
    const refreshToken = cookies?.refreshToken;
    if (typeof refreshToken !== 'string' || !refreshToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    const userWithToken = await this.authService.findUserByIdWithToken(
      payload.sub,
    );
    if (!userWithToken || userWithToken.refreshTokens.length === 0) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    let matchedToken;
    for (const token of userWithToken.refreshTokens) {
      const isMatch = await bcrypt.compare(refreshToken, token.hashedToken);
      if (isMatch) {
        matchedToken = token;
        break;
      }
    }
    if (!matchedToken || matchedToken.revoked === true) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    return {
      sub: userWithToken.id,
      refreshId: matchedToken.id,
    };
  }
}
