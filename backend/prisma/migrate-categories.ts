/**
 * Backfill categories from legacy products.category strings → categories + category_id.
 *
 * Prerequisites:
 *   npx prisma db push
 *   npx prisma generate
 *
 * Run:
 *   npm run db:migrate-categories
 *
 * Safe to re-run: only fills missing category rows / null category_id.
 */
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient({ log: ["error", "warn"] })

async function main() {
  const [{ total }] = await prisma.$queryRaw<[{ total: bigint }]>`
    SELECT COUNT(*)::bigint AS total
    FROM products
    WHERE category IS NOT NULL AND TRIM(category) <> ''
  `
  const [{ unlinked }] = await prisma.$queryRaw<[{ unlinked: bigint }]>`
    SELECT COUNT(*)::bigint AS unlinked
    FROM products
    WHERE category IS NOT NULL
      AND TRIM(category) <> ''
      AND category_id IS NULL
  `

  console.log(`Products with category text: ${total}`)
  console.log(`Still missing category_id:   ${unlinked}`)

  if (unlinked === 0n) {
    const catCount = await prisma.category.count()
    console.log(`Nothing to do. Categories table has ${catCount} rows.`)
    return
  }

  console.log("1/2 Creating category rows from distinct product.category values…")

  // Unique slug = slugify(name) + short id suffix (avoids collisions like
  // "Bottles, Jars & Jugs" vs "Bottles Jars and Jugs").
  const created = await prisma.$executeRaw`
    INSERT INTO categories (id, name, slug, is_active, created_at, updated_at)
    SELECT
      prepared.id,
      prepared.name,
      LEFT(
        TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(prepared.name), '[^a-z0-9]+', '-', 'g'))
          || '-' || SUBSTRING(REPLACE(prepared.id, '-', ''), 1, 8),
        200
      ),
      true,
      NOW(),
      NOW()
    FROM (
      SELECT
        gen_random_uuid()::text AS id,
        TRIM(category) AS name
      FROM (
        SELECT DISTINCT TRIM(category) AS category
        FROM products
        WHERE category IS NOT NULL AND TRIM(category) <> ''
      ) AS distinct_cats
    ) AS prepared
    ON CONFLICT (name) DO NOTHING
  `
  console.log(`   Inserted (new) category rows: ${created}`)

  console.log("2/2 Linking products.category_id …")

  const linked = await prisma.$executeRaw`
    UPDATE products p
    SET category_id = c.id
    FROM categories c
    WHERE p.category_id IS NULL
      AND p.category IS NOT NULL
      AND TRIM(p.category) <> ''
      AND c.name = TRIM(p.category)
  `
  console.log(`   Products linked: ${linked}`)

  const catCount = await prisma.category.count()
  const [{ stillNull }] = await prisma.$queryRaw<[{ stillNull: bigint }]>`
    SELECT COUNT(*)::bigint AS "stillNull"
    FROM products
    WHERE category IS NOT NULL
      AND TRIM(category) <> ''
      AND category_id IS NULL
  `

  console.log(`Done. Categories: ${catCount}. Still unlinked: ${stillNull}`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
