import Link from "next/link";
import { Heart, MessageSquare } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";

export interface ListCardData {
  id: string;
  title: string;
  description: string;
  updatedAt: Date | string;
  user: {
    handle: string;
    name: string | null;
    image: string | null;
  };
  items: Array<{
    game: {
      title: string;
      coverUrl: string;
    };
  }>;
  _count: {
    likes: number;
    comments: number;
  };
}

export function ListCard({ list }: { list: ListCardData }) {
  const thumbs = list.items.slice(0, 4);

  return (
    <Link
      href={`/lists/${list.id}`}
      className="group flex flex-col sm:flex-row gap-4 rounded-md border border-border bg-surface hover:border-primary/70 p-3.5 transition-all"
    >
      <div className="grid grid-cols-2 grid-rows-2 gap-1 w-full sm:w-44 aspect-video sm:aspect-auto sm:h-28 shrink-0 rounded-sm overflow-hidden bg-surface-dark border border-divider">
        {[0, 1, 2, 3].map((idx) => {
          const item = thumbs[idx];
          return item ? (
            <img
              key={idx}
              src={item.game.coverUrl}
              alt={item.game.title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div key={idx} className="w-full h-full bg-surface-light/40" />
          );
        })}
      </div>

      <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
        <div>
          <h3 className="font-body font-bold text-base text-text-primary group-hover:text-primary transition-colors line-clamp-1">
            {list.title}
          </h3>
          {list.description && (
            <p className="text-xs text-text-secondary line-clamp-2 mt-1">
              {list.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-tertiary">
          <div className="flex items-center gap-2">
            <img
              src={list.user.image || "/avatars/cat-teal.svg"}
              alt={list.user.name || list.user.handle}
              className="w-5 h-5 rounded-xs"
            />
            <span className="text-text-secondary font-medium">
              {list.user.name || list.user.handle}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span>{list.items.length} games</span>
            <span className="inline-flex items-center gap-1">
              <Heart className="w-3.5 h-3.5" />
              {list._count.likes}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5" />
              {list._count.comments}
            </span>
            <span>{formatRelativeTime(list.updatedAt)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
