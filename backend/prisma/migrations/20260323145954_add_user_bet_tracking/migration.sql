-- CreateTable
CREATE TABLE "public"."UserBet" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "predictionId" INTEGER NOT NULL,
    "followed" BOOLEAN NOT NULL DEFAULT true,
    "amount" DECIMAL(10,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserBet_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserBet_userId_predictionId_key" ON "public"."UserBet"("userId", "predictionId");

-- AddForeignKey
ALTER TABLE "public"."UserBet" ADD CONSTRAINT "UserBet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UserBet" ADD CONSTRAINT "UserBet_predictionId_fkey" FOREIGN KEY ("predictionId") REFERENCES "public"."Prediction"("id") ON DELETE CASCADE ON UPDATE CASCADE;
