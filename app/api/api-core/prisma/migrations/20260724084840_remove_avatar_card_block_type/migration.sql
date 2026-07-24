/*
  Warnings:

  - The values [AVATAR] on the enum `CardBlockType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "CardBlockType_new" AS ENUM ('TEXT', 'BUTTON', 'DIVIDER');
ALTER TABLE "card_blocks" ALTER COLUMN "type" TYPE "CardBlockType_new" USING ("type"::text::"CardBlockType_new");
ALTER TYPE "CardBlockType" RENAME TO "CardBlockType_old";
ALTER TYPE "CardBlockType_new" RENAME TO "CardBlockType";
DROP TYPE "public"."CardBlockType_old";
COMMIT;
