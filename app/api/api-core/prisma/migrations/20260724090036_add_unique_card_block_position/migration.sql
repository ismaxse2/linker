/*
  Warnings:

  - A unique constraint covering the columns `[card_id,position]` on the table `card_blocks` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "card_blocks_card_id_position_idx";

-- CreateIndex
CREATE UNIQUE INDEX "card_blocks_card_id_position_key" ON "card_blocks"("card_id", "position");
