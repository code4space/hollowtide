CREATE TABLE "sleeper_progress" (
	"player_id" uuid NOT NULL,
	"sleeper_id" text NOT NULL,
	"depth" integer DEFAULT 0 NOT NULL,
	"tries" integer DEFAULT 0 NOT NULL,
	"wins" integer DEFAULT 0 NOT NULL,
	"seen" text[] DEFAULT '{}' NOT NULL,
	"feats" text[] DEFAULT '{}' NOT NULL,
	"best" jsonb DEFAULT '{}'::jsonb NOT NULL,
	CONSTRAINT "sleeper_progress_player_id_sleeper_id_pk" PRIMARY KEY("player_id","sleeper_id"),
	CONSTRAINT "sleeper_progress_depth_range" CHECK ("sleeper_progress"."depth" between 0 and 3)
);
--> statement-breakpoint
ALTER TABLE "battles" ADD COLUMN "dive" jsonb;--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "flag" jsonb;--> statement-breakpoint
ALTER TABLE "sleeper_progress" ADD CONSTRAINT "sleeper_progress_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
UPDATE "players" SET "journey_step" = CASE "journey_step"
	WHEN 3 THEN 4 WHEN 4 THEN 6 WHEN 5 THEN 7 WHEN 6 THEN 8 WHEN 7 THEN 9 WHEN 8 THEN 11 WHEN 9 THEN 12 WHEN 10 THEN 14 WHEN 11 THEN 15
	ELSE "journey_step" END;
