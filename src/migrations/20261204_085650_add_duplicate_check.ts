import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "delegates" ADD COLUMN "import_needs_review" boolean DEFAULT false;
  ALTER TABLE "delegates" ADD COLUMN "import_issues" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "delegates" DROP COLUMN "import_needs_review";
  ALTER TABLE "delegates" DROP COLUMN "import_issues";`)
}
