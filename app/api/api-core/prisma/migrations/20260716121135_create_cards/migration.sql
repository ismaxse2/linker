-- CreateTable
CREATE TABLE "cards" (
    "id" TEXT NOT NULL,
    "public_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cards_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "cards_public_id_key" ON "cards"("public_id");

-- CreateIndex
CREATE INDEX "cards_user_id_idx" ON "cards"("user_id");
