CREATE TABLE "balances" (
	"player_id" uuid NOT NULL,
	"resource" text NOT NULL,
	"amount" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "balances_player_id_resource_pk" PRIMARY KEY("player_id","resource"),
	CONSTRAINT "balances_not_negative" CHECK ("balances"."amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "battles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player_id" uuid NOT NULL,
	"mode" text NOT NULL,
	"state" jsonb NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	"wager_id" uuid,
	"expedition_id" uuid,
	"tower_run_id" uuid,
	"island_id" text,
	"status" text DEFAULT 'active' NOT NULL,
	"rewards" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "counters" (
	"player_id" uuid NOT NULL,
	"key" text NOT NULL,
	"period" text DEFAULT '' NOT NULL,
	"value" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "counters_player_id_key_period_pk" PRIMARY KEY("player_id","key","period")
);
--> statement-breakpoint
CREATE TABLE "creatures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player_id" uuid NOT NULL,
	"species_id" integer NOT NULL,
	"level" integer DEFAULT 1 NOT NULL,
	"exp" integer DEFAULT 0 NOT NULL,
	"star" integer DEFAULT 1 NOT NULL,
	"temperament" text NOT NULL,
	"role_skill_rank" integer DEFAULT 1 NOT NULL,
	"element_skill_rank" integer DEFAULT 1 NOT NULL,
	"signature_skill_rank" integer DEFAULT 1 NOT NULL,
	"memories" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"caught_at" timestamp with time zone DEFAULT now() NOT NULL,
	"exiled_at" timestamp with time zone,
	CONSTRAINT "creatures_star_range" CHECK ("creatures"."star" between 1 and 5),
	CONSTRAINT "creatures_level_cap" CHECK ("creatures"."level" between 1 and "creatures"."star" * 30)
);
--> statement-breakpoint
CREATE TABLE "duel_invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"host_id" uuid NOT NULL,
	"guest_id" uuid,
	"code" text NOT NULL,
	"species" integer[] NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "duel_invites_host_id_unique" UNIQUE("host_id"),
	CONSTRAINT "duel_invites_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "duel_seats" (
	"duel_id" uuid NOT NULL,
	"side" integer NOT NULL,
	"player_id" uuid NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"misses" integer DEFAULT 0 NOT NULL,
	"rating_change" integer DEFAULT 0 NOT NULL,
	"rewards" jsonb,
	CONSTRAINT "duel_seats_duel_id_side_pk" PRIMARY KEY("duel_id","side")
);
--> statement-breakpoint
CREATE TABLE "duels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"counted" boolean NOT NULL,
	"state" jsonb NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	"ending" text,
	"turn_ends_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "encounters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player_id" uuid NOT NULL,
	"species_id" integer NOT NULL,
	"failed_throws" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "expeditions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player_id" uuid NOT NULL,
	"island_id" text NOT NULL,
	"node_id" text,
	"resolved" boolean DEFAULT true NOT NULL,
	"team" jsonb NOT NULL,
	"travel" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "friendships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sender_id" uuid NOT NULL,
	"receiver_id" uuid NOT NULL,
	"accepted" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "friendships_not_alone" CHECK ("friendships"."sender_id" <> "friendships"."receiver_id")
);
--> statement-breakpoint
CREATE TABLE "goal_claims" (
	"player_id" uuid NOT NULL,
	"goal_id" text NOT NULL,
	"period" text DEFAULT '' NOT NULL,
	"claimed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "goal_claims_player_id_goal_id_period_pk" PRIMARY KEY("player_id","goal_id","period")
);
--> statement-breakpoint
CREATE TABLE "island_progress" (
	"player_id" uuid NOT NULL,
	"island_id" text NOT NULL,
	"cleared" text[] NOT NULL,
	"revealed" text[] NOT NULL,
	"completed" boolean DEFAULT false NOT NULL,
	CONSTRAINT "island_progress_player_id_island_id_pk" PRIMARY KEY("player_id","island_id")
);
--> statement-breakpoint
CREATE TABLE "ledger" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"player_id" uuid NOT NULL,
	"resource" text NOT NULL,
	"delta" integer NOT NULL,
	"source" text NOT NULL,
	"key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "players" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"password_hash" text NOT NULL,
	"trainer_level" integer DEFAULT 1 NOT NULL,
	"trainer_exp" integer DEFAULT 0 NOT NULL,
	"draws_since_rare" integer DEFAULT 0 NOT NULL,
	"starter_taken" boolean DEFAULT false NOT NULL,
	"loadout" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"wins" integer DEFAULT 0 NOT NULL,
	"losses" integer DEFAULT 0 NOT NULL,
	"title_id" text,
	"tower_best" integer DEFAULT 0 NOT NULL,
	"rating" integer DEFAULT 1000 NOT NULL,
	"duels_won" integer DEFAULT 0 NOT NULL,
	"duels_lost" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player_id" uuid NOT NULL,
	"family" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	CONSTRAINT "sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "tower_records" (
	"player_id" uuid NOT NULL,
	"season" text NOT NULL,
	"floor" integer NOT NULL,
	"rounds" integer NOT NULL,
	"species_id" integer NOT NULL,
	"reached_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tower_records_player_id_season_pk" PRIMARY KEY("player_id","season")
);
--> statement-breakpoint
CREATE TABLE "tower_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player_id" uuid NOT NULL,
	"season" text NOT NULL,
	"floor" integer NOT NULL,
	"start_floor" integer NOT NULL,
	"rounds" integer DEFAULT 0 NOT NULL,
	"team" jsonb NOT NULL,
	"boons" text[] NOT NULL,
	"offers" text[] NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "balances" ADD CONSTRAINT "balances_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "battles" ADD CONSTRAINT "battles_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "battles" ADD CONSTRAINT "battles_expedition_id_expeditions_id_fk" FOREIGN KEY ("expedition_id") REFERENCES "public"."expeditions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "battles" ADD CONSTRAINT "battles_tower_run_id_tower_runs_id_fk" FOREIGN KEY ("tower_run_id") REFERENCES "public"."tower_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "counters" ADD CONSTRAINT "counters_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "creatures" ADD CONSTRAINT "creatures_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duel_invites" ADD CONSTRAINT "duel_invites_host_id_players_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duel_invites" ADD CONSTRAINT "duel_invites_guest_id_players_id_fk" FOREIGN KEY ("guest_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duel_seats" ADD CONSTRAINT "duel_seats_duel_id_duels_id_fk" FOREIGN KEY ("duel_id") REFERENCES "public"."duels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "duel_seats" ADD CONSTRAINT "duel_seats_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "encounters" ADD CONSTRAINT "encounters_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expeditions" ADD CONSTRAINT "expeditions_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_sender_id_players_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_receiver_id_players_id_fk" FOREIGN KEY ("receiver_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_claims" ADD CONSTRAINT "goal_claims_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "island_progress" ADD CONSTRAINT "island_progress_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger" ADD CONSTRAINT "ledger_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tower_records" ADD CONSTRAINT "tower_records_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tower_runs" ADD CONSTRAINT "tower_runs_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "battles_one_active" ON "battles" USING btree ("player_id") WHERE "battles"."status" = 'active';--> statement-breakpoint
CREATE INDEX "creatures_owner_idx" ON "creatures" USING btree ("player_id") WHERE "creatures"."exiled_at" is null;--> statement-breakpoint
CREATE INDEX "duel_invites_guest_idx" ON "duel_invites" USING btree ("guest_id");--> statement-breakpoint
CREATE INDEX "duel_seats_player_idx" ON "duel_seats" USING btree ("player_id");--> statement-breakpoint
CREATE UNIQUE INDEX "duel_seats_one_active" ON "duel_seats" USING btree ("player_id") WHERE "duel_seats"."active";--> statement-breakpoint
CREATE INDEX "duels_running_idx" ON "duels" USING btree ("id") WHERE "duels"."ending" is null;--> statement-breakpoint
CREATE INDEX "encounters_seen_idx" ON "encounters" USING btree ("player_id","species_id");--> statement-breakpoint
CREATE UNIQUE INDEX "encounters_one_open" ON "encounters" USING btree ("player_id") WHERE "encounters"."status" = 'open';--> statement-breakpoint
CREATE UNIQUE INDEX "expeditions_one_active" ON "expeditions" USING btree ("player_id") WHERE "expeditions"."status" = 'active';--> statement-breakpoint
CREATE UNIQUE INDEX "friendships_one_per_pair" ON "friendships" USING btree (least("sender_id", "receiver_id"),greatest("sender_id", "receiver_id"));--> statement-breakpoint
CREATE INDEX "friendships_sender_idx" ON "friendships" USING btree ("sender_id");--> statement-breakpoint
CREATE INDEX "friendships_receiver_idx" ON "friendships" USING btree ("receiver_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ledger_once" ON "ledger" USING btree ("player_id","key","resource");--> statement-breakpoint
CREATE UNIQUE INDEX "players_username_unique" ON "players" USING btree (lower("username"));--> statement-breakpoint
CREATE INDEX "sessions_family_idx" ON "sessions" USING btree ("family");--> statement-breakpoint
CREATE INDEX "sessions_player_idx" ON "sessions" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX "tower_records_board_idx" ON "tower_records" USING btree ("season","floor" DESC NULLS LAST,"rounds","reached_at");--> statement-breakpoint
CREATE UNIQUE INDEX "tower_runs_one_active" ON "tower_runs" USING btree ("player_id") WHERE "tower_runs"."status" = 'active';