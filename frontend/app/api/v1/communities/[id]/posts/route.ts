// ============================================================
// ARENA X — Community Posts API Route (GET/POST /communities/[id]/posts)
// Secure: Profanity checks, bad words masking, automatic user ban gates
// ============================================================

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, validate, success, error } from "@/lib/api-helpers";
import { createPostSchema } from "@/lib/validators";
import { moderateText } from "@/lib/moderation";

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  try {
    const posts = await prisma.post.findMany({
      where: {
        communityId: params.id,
        hidden: false,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            username: true,
            avatar: true,
            tag: true,
          },
        },
        likes: true,
        _count: {
          select: { comments: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const adapted = posts.map((p: any) => {
      const likesCount = p.likes.filter((l: any) => l.type === "like").length;
      const winCount = p.likes.filter((l: any) => l.type === "win").length;
      const lossCount = p.likes.filter((l: any) => l.type === "loss").length;

      return {
        ...p,
        likes: likesCount,
        winCount,
        lossCount,
        replies: p._count.comments,
      };
    });

    return success(adapted);
  } catch (err: any) {
    console.error("List Posts Error:", err);
    return error("Internal server error listing posts", 500);
  }
}

export async function POST(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  try {
    const auth = await requireAuth(req);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => ({}));
    
    const validationResult = await validate(createPostSchema, body);
    if (validationResult.error) return validationResult.error;

    const { text } = validationResult.data;

    const modResult = await moderateText(auth.user.userId, text);

    if (modResult.shouldBan) {
      return error("Your account has been banned due to repeated profanity violations.");
    }

    const post = await prisma.post.create({
      data: {
        communityId: params.id,
        authorId: auth.user.userId,
        text: modResult.cleanedText,
      },
    });

    return success({
      message: modResult.isToxic 
        ? "Post created, but flagged and cleaned for toxic content." 
        : "Post created successfully",
      post,
    }, 201);

  } catch (err: any) {
    console.error("Create Post Error:", err);
    return error("Internal server error creating post", 500);
  }
}
