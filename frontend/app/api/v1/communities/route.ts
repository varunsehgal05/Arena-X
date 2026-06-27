// ============================================================
// ARENA X — Communities API Route (GET /communities, POST /communities)
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, validate, success, error } from "@/lib/api-helpers";
import { createCommunitySchema } from "@/lib/validators";

export async function GET(req: NextRequest) {
  try {
    const communities = await prisma.community.findMany({
      where: { banned: false },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            username: true,
            avatar: true,
          },
        },
        _count: {
          select: { members: true, posts: true },
        },
      },
    });

    const adapted = communities.map((c: any) => ({
      ...c,
      memberCount: c._count.members,
      postCount: c._count.posts,
    }));

    return success(adapted);
  } catch (err: any) {
    console.error("List Communities Error:", err);
    return error("Internal server error listing communities", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    
    const validationResult = await validate(createCommunitySchema, body);
    if (validationResult.error) return validationResult.error;

    const { name, description, category, icon } = validationResult.data;

    const exists = await prisma.community.findUnique({
      where: { name },
    });

    if (exists) {
      return error("A community with this name already exists.");
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    const community = await prisma.community.create({
      data: {
        name,
        slug,
        description: description || "",
        category,
        icon: icon || "💬",
        creatorId: auth.user.userId,
      },
    });

    return success({
      message: "Community created successfully",
      community,
    }, 201);

  } catch (err: any) {
    console.error("Create Community Error:", err);
    return error("Internal server error creating community", 500);
  }
}
