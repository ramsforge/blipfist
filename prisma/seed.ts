import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { ensureGameCoverSvg } from "./cover-generator";
import { SEED_GAMES, SEED_SERIES } from "./seed-data";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Blipfist database...");

  // 1. Games + covers + initial deals
  const gameBySlug = new Map<string, string>();

  for (const item of SEED_GAMES) {
    const coverUrl = ensureGameCoverSvg({
      slug: item.slug,
      title: item.title,
      accentColor: item.accentColor,
      genre: item.genres[0] ?? "Game",
      year: item.releaseYear,
    });

    const game = await prisma.game.upsert({
      where: { slug: item.slug },
      update: {
        title: item.title,
        description: item.description,
        coverUrl,
        accentColor: item.accentColor,
        releaseDate: new Date(item.releaseDate),
        releaseYear: item.releaseYear,
        developer: item.developer,
        publisher: item.publisher,
        officialUrl: item.officialUrl ?? null,
        status: item.status,
        esrbRating: item.esrbRating,
        genres: item.genres,
        platforms: item.platforms,
        tags: item.tags,
        screenshots: [coverUrl, coverUrl, coverUrl],
        viewCount: item.viewCount,
        isTrending: Boolean(item.isTrending),
        isSpotlight: Boolean(item.isSpotlight),
        externalSource: "seed",
      },
      create: {
        slug: item.slug,
        title: item.title,
        description: item.description,
        coverUrl,
        accentColor: item.accentColor,
        releaseDate: new Date(item.releaseDate),
        releaseYear: item.releaseYear,
        developer: item.developer,
        publisher: item.publisher,
        officialUrl: item.officialUrl ?? null,
        status: item.status,
        esrbRating: item.esrbRating,
        genres: item.genres,
        platforms: item.platforms,
        tags: item.tags,
        screenshots: [coverUrl, coverUrl, coverUrl],
        viewCount: item.viewCount,
        isTrending: Boolean(item.isTrending),
        isSpotlight: Boolean(item.isSpotlight),
        externalSource: "seed",
      },
    });

    gameBySlug.set(item.slug, game.id);

    if (item.deals) {
      for (const deal of item.deals) {
        const discountPct = Math.round(
          ((deal.regularPrice - deal.salePrice) / deal.regularPrice) * 100
        );
        await prisma.storeListing.upsert({
          where: {
            gameId_storeName_region: {
              gameId: game.id,
              storeName: deal.storeName,
              region: "US",
            },
          },
          update: {
            regularPrice: deal.regularPrice,
            salePrice: deal.salePrice,
            discountPct,
            dealUrl: `https://www.cheapshark.com/`,
          },
          create: {
            gameId: game.id,
            storeName: deal.storeName,
            region: "US",
            currency: "USD",
            regularPrice: deal.regularPrice,
            salePrice: deal.salePrice,
            discountPct,
            dealUrl: `https://www.cheapshark.com/`,
          },
        });
      }
    }
  }

  // 2. Community users
  const defaultHash = await bcrypt.hash("BlipfistSeed#2026", 10);
  const seedUsers = [
    {
      handle: "andre16",
      name: "Andre M.",
      email: "andre16@blipfist.local",
      image: "/avatars/cat-violet.svg",
      bio: "Story-driven RPGs, western epics, and tough Souls bosses.",
    },
    {
      handle: "straycheckpoint",
      name: "Stray Checkpoint",
      email: "stray@blipfist.local",
      image: "/avatars/cat-teal.svg",
      bio: "Curating atmospheric worlds and late-night backlog runs.",
    },
    {
      handle: "nathanballingerofficial",
      name: "Nathan Ballinger",
      email: "nathan@blipfist.local",
      image: "/avatars/bot-amber.svg",
      bio: "Competitive kart racer and indie metroidvania completionist.",
    },
    {
      handle: "pixelronin",
      name: "Pixel Ronin",
      email: "ronin@blipfist.local",
      image: "/avatars/knight-gold.svg",
      bio: "Parry timings, retro soundtracks, and 100% Platinum hunts.",
    },
    {
      handle: "neovalkyrie",
      name: "Neo Valkyrie",
      email: "valkyrie@blipfist.local",
      image: "/avatars/ghost-cyan.svg",
      bio: "Cyberpunk worlds, immersive sims, and CRPG builds.",
    },
    {
      handle: "slimeking",
      name: "Slime King",
      email: "slime@blipfist.local",
      image: "/avatars/slime-green.svg",
      bio: "Nintendo nostalgic and couch co-op enthusiast.",
    },
  ];

  const userByHandle = new Map<string, string>();
  for (const u of seedUsers) {
    const user = await prisma.user.upsert({
      where: { handle: u.handle },
      update: { name: u.name, image: u.image, bio: u.bio },
      create: {
        handle: u.handle,
        name: u.name,
        email: u.email,
        passwordHash: defaultHash,
        image: u.image,
        bio: u.bio,
      },
    });
    userByHandle.set(u.handle, user.id);
  }

  // 3. Follows
  const followPairs: Array<[string, string]> = [
    ["straycheckpoint", "andre16"],
    ["nathanballingerofficial", "andre16"],
    ["pixelronin", "andre16"],
    ["neovalkyrie", "andre16"],
    ["andre16", "straycheckpoint"],
    ["andre16", "pixelronin"],
    ["andre16", "neovalkyrie"],
  ];
  for (const [follower, following] of followPairs) {
    const fId = userByHandle.get(follower);
    const tId = userByHandle.get(following);
    if (fId && tId) {
      await prisma.follow.upsert({
        where: { followerId_followingId: { followerId: fId, followingId: tId } },
        update: {},
        create: { followerId: fId, followingId: tId },
      });
    }
  }

  // 4. Library Entries (drives Community Tier, 5-axis radar, and Tier Lists)
  const rankings: Array<{
    handle: string;
    slug: string;
    status: string;
    platform: string;
    tier: string;
    scores: [number, number, number, number, number];
  }> = [
    { handle: "andre16", slug: "red-dead-redemption-2", status: "Completed", platform: "PC", tier: "A", scores: [10, 7, 10, 10, 7] },
    { handle: "straycheckpoint", slug: "red-dead-redemption-2", status: "100% Completed", platform: "Playstation", tier: "S", scores: [10, 9, 10, 9, 9] },
    { handle: "pixelronin", slug: "red-dead-redemption-2", status: "Completed", platform: "PC", tier: "S", scores: [9, 8, 9, 9, 8] },
    { handle: "neovalkyrie", slug: "red-dead-redemption-2", status: "Playing", platform: "PC", tier: "A", scores: [9, 8, 9, 8, 8] },
    { handle: "nathanballingerofficial", slug: "red-dead-redemption-2", status: "Completed", platform: "Xbox", tier: "B", scores: [8, 7, 9, 8, 8] },
    { handle: "slimeking", slug: "red-dead-redemption-2", status: "Completed", platform: "PC", tier: "S", scores: [10, 9, 10, 9, 8] },

    { handle: "andre16", slug: "grand-theft-auto-v", status: "Completed", platform: "PC", tier: "A", scores: [8, 8, 8, 9, 8] },
    { handle: "straycheckpoint", slug: "grand-theft-auto-v", status: "Completed", platform: "Playstation", tier: "A", scores: [8, 9, 8, 9, 8] },
    { handle: "pixelronin", slug: "grand-theft-auto-v", status: "100% Completed", platform: "PC", tier: "S", scores: [9, 9, 9, 9, 9] },

    { handle: "andre16", slug: "elden-ring", status: "100% Completed", platform: "PC", tier: "S", scores: [8, 10, 9, 9, 8] },
    { handle: "pixelronin", slug: "elden-ring", status: "100% Completed", platform: "PC", tier: "S", scores: [8, 10, 10, 10, 8] },
    { handle: "neovalkyrie", slug: "elden-ring", status: "Completed", platform: "Playstation", tier: "S", scores: [9, 10, 9, 9, 9] },

    { handle: "pixelronin", slug: "sekiro-shadows-die-twice", status: "100% Completed", platform: "PC", tier: "S", scores: [8, 10, 9, 9, 9] },
    { handle: "andre16", slug: "bloodborne", status: "Completed", platform: "Playstation", tier: "S", scores: [9, 10, 8, 10, 7] },
    { handle: "pixelronin", slug: "dark-souls-iii", status: "Completed", platform: "PC", tier: "A", scores: [8, 9, 8, 9, 9] },

    { handle: "neovalkyrie", slug: "cyberpunk-2077", status: "100% Completed", platform: "PC", tier: "S", scores: [9, 9, 10, 10, 9] },
    { handle: "andre16", slug: "cyberpunk-2077", status: "Completed", platform: "PC", tier: "A", scores: [9, 8, 10, 9, 8] },

    { handle: "neovalkyrie", slug: "baldurs-gate-3", status: "Completed", platform: "PC", tier: "S", scores: [10, 10, 9, 9, 8] },
    { handle: "straycheckpoint", slug: "baldurs-gate-3", status: "Playing", platform: "PC", tier: "S", scores: [10, 9, 9, 9, 9] },

    { handle: "andre16", slug: "the-witcher-3-wild-hunt", status: "Completed", platform: "PC", tier: "S", scores: [10, 8, 9, 10, 9] },
    { handle: "straycheckpoint", slug: "hollow-knight", status: "100% Completed", platform: "Nintendo", tier: "S", scores: [8, 10, 9, 10, 10] },
    { handle: "nathanballingerofficial", slug: "hollow-knight", status: "Completed", platform: "PC", tier: "S", scores: [8, 10, 9, 10, 10] },
    { handle: "pixelronin", slug: "hades-ii", status: "Playing", platform: "PC", tier: "S", scores: [9, 10, 9, 10, 10] },
    { handle: "neovalkyrie", slug: "clair-obscur-expedition-33", status: "Completed", platform: "PC", tier: "S", scores: [10, 9, 10, 10, 9] },
    { handle: "slimeking", slug: "zelda-breath-of-the-wild", status: "100% Completed", platform: "Nintendo", tier: "S", scores: [8, 10, 9, 9, 8] },
    { handle: "slimeking", slug: "zelda-tears-of-the-kingdom", status: "Completed", platform: "Nintendo", tier: "S", scores: [8, 10, 9, 9, 8] },
    { handle: "slimeking", slug: "zelda-ocarina-of-time", status: "Completed", platform: "Nintendo", tier: "S", scores: [9, 9, 7, 10, 8] },
    { handle: "nathanballingerofficial", slug: "mario-kart-8-deluxe", status: "Playing", platform: "Nintendo", tier: "S", scores: [6, 10, 9, 10, 10] },
    { handle: "slimeking", slug: "mario-kart-double-dash", status: "Completed", platform: "Nintendo", tier: "S", scores: [6, 10, 8, 9, 10] },
    { handle: "andre16", slug: "god-of-war-2018", status: "Completed", platform: "PC", tier: "A", scores: [9, 9, 10, 9, 9] },
    { handle: "andre16", slug: "the-last-of-us", status: "Completed", platform: "Playstation", tier: "S", scores: [10, 8, 9, 10, 9] },
    { handle: "andre16", slug: "fallout-new-vegas", status: "Completed", platform: "PC", tier: "S", scores: [10, 8, 6, 8, 7] },
    { handle: "andre16", slug: "batman-arkham-city", status: "Completed", platform: "PC", tier: "A", scores: [9, 9, 8, 8, 9] },
    { handle: "andre16", slug: "marvels-spider-man", status: "Completed", platform: "Playstation", tier: "A", scores: [8, 9, 9, 8, 9] },
    { handle: "andre16", slug: "astro-bot", status: "Completed", platform: "Playstation", tier: "S", scores: [7, 10, 9, 9, 10] },
  ];

  for (const r of rankings) {
    const userId = userByHandle.get(r.handle);
    const gameId = gameBySlug.get(r.slug);
    if (!userId || !gameId) continue;

    await prisma.libraryEntry.upsert({
      where: { userId_gameId: { userId, gameId } },
      update: {
        status: r.status,
        platform: r.platform,
        ownership: "Owned",
        tier: r.tier,
        storyScore: r.scores[0],
        gameplayScore: r.scores[1],
        graphicsScore: r.scores[2],
        soundScore: r.scores[3],
        performanceScore: r.scores[4],
      },
      create: {
        userId,
        gameId,
        status: r.status,
        platform: r.platform,
        ownership: "Owned",
        tier: r.tier,
        storyScore: r.scores[0],
        gameplayScore: r.scores[1],
        graphicsScore: r.scores[2],
        soundScore: r.scores[3],
        performanceScore: r.scores[4],
      },
    });
  }

  // 5. Reviews & comments (only seed if empty so re-runs are idempotent)
  const existingReviewsCount = await prisma.review.count();
  if (existingReviewsCount === 0) {
    const seedReviews = [
      {
        handle: "andre16",
        slug: "red-dead-redemption-2",
        tier: "A",
        status: "Completed",
        platform: "PC",
        scores: [10, 7, 10, 10, 7],
        hasSpoilers: false,
        body: "An unmatched western slow burn. Arthur Morgan's arc carries every deliberate camp animation and sweeping horseback ride across the Heartlands, even when mission pacing clings tightly to Rockstar's strict rails.",
      },
      {
        handle: "straycheckpoint",
        slug: "red-dead-redemption-2",
        tier: "S",
        status: "100% Completed",
        platform: "Playstation",
        scores: [10, 9, 10, 9, 9],
        hasSpoilers: false,
        body: "Still the gold standard for reactive open worlds. Every campsite song, weather front, and stranger encounter feels alive years after release.",
      },
      {
        handle: "pixelronin",
        slug: "elden-ring",
        tier: "S",
        status: "100% Completed",
        platform: "PC",
        scores: [8, 10, 10, 10, 8],
        hasSpoilers: false,
        body: "Exploration without hand-holding at its finest. Every horizon vista hides an entire subterranean dungeon, and Shadow of the Erdtree only deepens the build craft.",
      },
      {
        handle: "neovalkyrie",
        slug: "clair-obscur-expedition-33",
        tier: "S",
        status: "Completed",
        platform: "PC",
        scores: [10, 9, 10, 10, 9],
        hasSpoilers: false,
        body: "Parrying inside a turn-based RPG sounds wild until you hit your first counter chain with an orchestral swell behind it. Instant modern classic.",
      },
      {
        handle: "nathanballingerofficial",
        slug: "hollow-knight",
        tier: "S",
        status: "Completed",
        platform: "PC",
        scores: [8, 10, 9, 10, 10],
        hasSpoilers: false,
        body: "Crisp movement, haunting piano leitmotifs in City of Tears, and boss fights that reward pattern mastery over brute stats.",
      },
    ];

    for (const item of seedReviews) {
      const userId = userByHandle.get(item.handle);
      const gameId = gameBySlug.get(item.slug);
      if (!userId || !gameId) continue;

      const review = await prisma.review.create({
        data: {
          userId,
          gameId,
          tier: item.tier,
          status: item.status,
          platform: item.platform,
          storyScore: item.scores[0],
          gameplayScore: item.scores[1],
          graphicsScore: item.scores[2],
          soundScore: item.scores[3],
          performanceScore: item.scores[4],
          body: item.body,
          hasSpoilers: item.hasSpoilers,
        },
      });

      const commenterId = userByHandle.get("pixelronin");
      const replierId = userByHandle.get("andre16");
      if (commenterId && replierId && commenterId !== userId) {
        const parent = await prisma.reviewComment.create({
          data: {
            reviewId: review.id,
            userId: commenterId,
            body: "Spot-on radar breakdown—the soundtrack and lighting carry so much mood.",
          },
        });
        await prisma.reviewComment.create({
          data: {
            reviewId: review.id,
            userId: replierId,
            parentId: parent.id,
            body: "100% agreed, especially once Chapter 4 opens up Saint Denis.",
          },
        });
      }

      for (const likerHandle of ["straycheckpoint", "neovalkyrie", "slimeking"]) {
        const likerId = userByHandle.get(likerHandle);
        if (likerId && likerId !== userId) {
          await prisma.reviewLike.upsert({
            where: { userId_reviewId: { userId: likerId, reviewId: review.id } },
            update: {},
            create: { userId: likerId, reviewId: review.id },
          });
        }
      }
    }
  }

  // 6. Curated Lists
  const existingListsCount = await prisma.gameList.count();
  if (existingListsCount === 0) {
    const seedLists = [
      {
        handle: "straycheckpoint",
        title: "For when you want to be somewhere else",
        description:
          "Worlds so atmospheric you boot them up just to walk around, soak in the weather, and forget the clock.",
        items: [
          { slug: "red-dead-redemption-2", note: "Riding slowly through Big Valley at sunrise hits like nowhere else." },
          { slug: "cyberpunk-2077", note: "Neon rain bouncing off Kabuki market alleys after midnight." },
          { slug: "zelda-breath-of-the-wild", note: "Just wind, grass, and a distant shrine glow on the horizon." },
          { slug: "hollow-knight", note: "Sitting on the Queen's Gardens bench listening to the rain." },
          { slug: "elden-ring", note: "Siofra River elevator reveal—nothing prepares you for that sky." },
          { slug: "the-witcher-3-wild-hunt", note: "Toussaint vineyards when you just want warm sunlight." },
        ],
      },
      {
        handle: "pixelronin",
        title: "Combat systems that ruin other action games",
        description:
          "Once these parry windows, posture meters, and boss cadences click, everything else feels sluggish.",
        items: [
          { slug: "sekiro-shadows-die-twice", note: "Pure rhythm duel perfection against Isshin." },
          { slug: "bloodborne", note: "Rally mechanic rewards fearless aggression." },
          { slug: "elden-ring", note: "Endless weapon arts and boss variety." },
          { slug: "hades-ii", note: "Arcana boons and snappy dash-casts never get old." },
        ],
      },
      {
        handle: "neovalkyrie",
        title: "Choices that actually reshape the finale",
        description: "RPGs where dialogue checks, factions, and party alliances leave real scars.",
        items: [
          { slug: "baldurs-gate-3", note: "Act 1 alone has twenty ways out of every problem." },
          { slug: "fallout-new-vegas", note: "Every faction in the Mojave remembers your reputation." },
          { slug: "cyberpunk-2077", note: "Phantom Liberty endings still haunt me." },
          { slug: "the-witcher-3-wild-hunt", note: "Bloody Baron remains peak RPG writing." },
        ],
      },
      {
        handle: "nathanballingerofficial",
        title: "Couch co-op & party hall of fame",
        description: "Guaranteed crowd-pleasers when friends are over on Friday night.",
        items: [
          { slug: "mario-kart-8-deluxe", note: "96 tracks and infinite chaos." },
          { slug: "mario-kart-double-dash", note: "Two-per-kart co-op drifting still rules." },
          { slug: "split-fiction", note: "Non-stop two-player set pieces." },
          { slug: "halo-3", note: "Legendary campaign split-screen." },
        ],
      },
    ];

    for (const lst of seedLists) {
      const ownerId = userByHandle.get(lst.handle);
      if (!ownerId) continue;

      const created = await prisma.gameList.create({
        data: {
          title: lst.title,
          description: lst.description,
          userId: ownerId,
        },
      });

      let rank = 1;
      for (const entry of lst.items) {
        const gId = gameBySlug.get(entry.slug);
        if (!gId) continue;
        await prisma.gameListItem.create({
          data: {
            listId: created.id,
            gameId: gId,
            rank: rank++,
            note: entry.note,
          },
        });
      }

      for (const likerHandle of ["andre16", "slimeking", "neovalkyrie"]) {
        const likerId = userByHandle.get(likerHandle);
        if (likerId && likerId !== ownerId) {
          await prisma.gameListLike.upsert({
            where: { userId_listId: { userId: likerId, listId: created.id } },
            update: {},
            create: { userId: likerId, listId: created.id },
          });
        }
      }

      const commenterId = userByHandle.get("andre16");
      if (commenterId && commenterId !== ownerId) {
        await prisma.gameListComment.create({
          data: {
            listId: created.id,
            userId: commenterId,
            body: "Instant bookmark—Big Valley in RDR2 is peak comfort gaming.",
          },
        });
      }
    }
  }

  // 7. TierListSeries
  for (const s of SEED_SERIES) {
    const series = await prisma.tierListSeries.upsert({
      where: { slug: s.slug },
      update: { title: s.title, description: s.description },
      create: { slug: s.slug, title: s.title, description: s.description },
    });

    for (let i = 0; i < s.gameSlugs.length; i++) {
      const gId = gameBySlug.get(s.gameSlugs[i]);
      if (!gId) continue;
      await prisma.tierListSeriesGame.upsert({
        where: { seriesId_gameId: { seriesId: series.id, gameId: gId } },
        update: { order: i + 1 },
        create: { seriesId: series.id, gameId: gId, order: i + 1 },
      });
    }
  }

  // 8. Today's Debate: mario-kart
  const debate = await prisma.debate.upsert({
    where: { slug: "mario-kart" },
    update: {
      title: "RANKING MARIO KART",
      subtitle: "Where does every Mario Kart rank from S to F?",
      isActive: true,
    },
    create: {
      slug: "mario-kart",
      title: "RANKING MARIO KART",
      subtitle: "Where does every Mario Kart rank from S to F?",
      isActive: true,
    },
  });

  const debateGames: Array<{ slug: string; authorTakeTier: string }> = [
    { slug: "mario-kart-double-dash", authorTakeTier: "S" },
    { slug: "mario-kart-ds", authorTakeTier: "S" },
    { slug: "mario-kart-8-deluxe", authorTakeTier: "S" },
    { slug: "mario-kart-wii", authorTakeTier: "S" },
    { slug: "mario-kart-world", authorTakeTier: "A" },
    { slug: "mario-kart-64", authorTakeTier: "A" },
    { slug: "mario-kart-7", authorTakeTier: "A" },
  ];

  for (let i = 0; i < debateGames.length; i++) {
    const gId = gameBySlug.get(debateGames[i].slug);
    if (!gId) continue;
    await prisma.debateGame.upsert({
      where: { debateId_gameId: { debateId: debate.id, gameId: gId } },
      update: { authorTakeTier: debateGames[i].authorTakeTier, order: i + 1 },
      create: {
        debateId: debate.id,
        gameId: gId,
        authorTakeTier: debateGames[i].authorTakeTier,
        order: i + 1,
      },
    });
  }

  const existingDebateComments = await prisma.debateComment.count({
    where: { debateId: debate.id },
  });
  if (existingDebateComments === 0) {
    const nathanId = userByHandle.get("nathanballingerofficial");
    if (nathanId) {
      await prisma.debateComment.create({
        data: {
          debateId: debate.id,
          userId: nathanId,
          body: "World should be B tier, DS should be S, Double Dash should be S tier",
        },
      });
    }
  }

  console.log("Seed complete.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
