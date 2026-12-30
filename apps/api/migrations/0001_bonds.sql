ALTER TABLE "creatures" ADD COLUMN "affinity" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "creatures" ADD COLUMN "care" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "creatures" ADD COLUMN "look" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "journey_step" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "creatures" ADD CONSTRAINT "creatures_affinity_not_negative" CHECK ("creatures"."affinity" >= 0);--> statement-breakpoint
-- Whoever played before the guide has learned it all
UPDATE "players" SET "journey_step" = 11 WHERE "starter_taken";--> statement-breakpoint
-- What was known about a kind got a new name
UPDATE "counters" SET "key" = 'known:' || substr("key", 6) WHERE "key" LIKE 'bond:%';
