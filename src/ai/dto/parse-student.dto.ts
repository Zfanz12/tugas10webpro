import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class ParseStudentDto {
  @IsString({ message: 'Teks input harus berupa string.' })
  @IsNotEmpty({ message: 'Teks deskripsi mahasiswa tidak boleh kosong.' })
  @MinLength(10, {
    message: 'Teks terlalu pendek (minimal 10 karakter agar dapat diekstrak).',
  })
  @MaxLength(1500, {
    message: 'Teks terlalu panjang (maksimal 1500 karakter).',
  })
  text!: string;
}
