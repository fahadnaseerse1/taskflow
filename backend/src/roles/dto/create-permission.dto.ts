import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreatePermissionDto {
  // The group it appears under, for example "Reports"
  @IsString()
  @MinLength(2)
  @MaxLength(30)
  @Matches(/^[A-Za-z][A-Za-z0-9 &]*$/, {
    message: 'Module can use letters, numbers, spaces and &',
  })
  module: string;

  // What the right allows, for example "Export reports"
  @IsString()
  @MinLength(3)
  @MaxLength(60)
  @Matches(/[A-Za-z0-9]/, {
    message: 'Name needs at least one letter or number',
  })
  label: string;
}