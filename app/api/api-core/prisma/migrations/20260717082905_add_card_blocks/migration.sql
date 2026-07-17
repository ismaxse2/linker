-- CreateEnum
CREATE TYPE "CardBlockType" AS ENUM ('AVATAR', 'TEXT', 'BUTTON', 'DIVIDER');

-- CreateTable
CREATE TABLE "card_blocks" (
    "id" TEXT NOT NULL,
    "card_id" TEXT NOT NULL,
    "type" "CardBlockType" NOT NULL,
    "position" INTEGER NOT NULL,
    "data" JSONB NOT NULL,

    CONSTRAINT "card_blocks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "card_blocks_card_id_position_idx" ON "card_blocks"("card_id", "position");

-- AddForeignKey
ALTER TABLE "card_blocks" ADD CONSTRAINT "card_blocks_card_id_fkey" FOREIGN KEY ("card_id") REFERENCES "cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;
