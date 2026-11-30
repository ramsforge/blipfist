"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Check, Share2 } from "lucide-react";
import { AuthGateModal } from "@/components/AuthGateModal";

export function ProfileFollowShareButtons({
  handle,
  isSelf,
  initialFollowing,
  initialFollowerCount,
}: {
  handle: string;
  isSelf: boolean;
  initialFollowing: boolean;
  initialFollowerCount: number;
}) {
  const { status } = useSession();
  const [following, setFollowing] = useState(initialFollowing);
  const [followerCount, setFollowerCount] = useState(initialFollowerCount);
  const [copied, setCopied] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);

  const toggleFollow = async () => {
    if (status !== "authenticated") {
      setGateOpen(true);
      return;
    }
    const res = await fetch(`/api/users/${encodeURIComponent(handle)}/follow`, {
      method: "POST",
    });
    if (res.ok) {
      const data = await res.json();
      setFollowing(data.following);
      setFollowerCount(data.followerCount);
    }
  };

  const handleShare = async () => {
    await navigator.clipboard?.writeText(window.location.href).catch(() => null);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {!isSelf && (
          <button
            type="button"
            onClick={toggleFollow}
            className={`px-4 py-2 rounded-sm font-heading text-xs font-bold cursor-pointer transition-colors ${
              following
                ? "border border-primary bg-primary/15 text-primary"
                : "bg-primary text-bg-dark hover:bg-primary-light"
            }`}
          >
            {following ? "FOLLOWING" : "+ FOLLOW"} ({followerCount})
          </button>
        )}

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-border bg-surface-dark text-xs font-heading text-text-secondary hover:text-primary cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{copied ? "COPIED" : "SHARE"}</span>
        </button>
      </div>

      <AuthGateModal
        open={gateOpen}
        onClose={() => setGateOpen(false)}
        actionText={`follow @${handle} and see their activity in your feed!`}
      />
    </>
  );
}
