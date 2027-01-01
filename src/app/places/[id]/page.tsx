// src/app/places/[id]/page.tsx
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import CommentThread from "@/components/CommentThread";
import BookmarkButton from "@/components/BookmarkButton";
import ShareButton from "@/components/ShareButton";
import { canModifyContent, getCurrentAppUser } from "@/lib/content/permissions";

export default async function PlaceSharePage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	const supabase = await createSupabaseServerClient();

	const { data: place } = await supabase
		.from("places")
		.select("id, name, latitude, longitude, description, confidence, created_by")
		.eq("id", id)
		.eq("status", "approved")
		.single();

	if (!place) notFound();

	const user = await getCurrentAppUser();
	const canEdit = canModifyContent(user, place.created_by);

	return (
		<main className="p-8 font-sans max-w-xl mx-auto text-clay-900 space-y-4">
			<h1 className="text-2xl font-semibold">{place.name}</h1>
			<p className="text-sm text-clay-600">Confidence: {place.confidence}</p>
			{place.description && <p className="text-sm text-clay-800">{place.description}</p>}
			<div className="flex flex-wrap items-center gap-3">
				<a href={`/?focusPlace=${place.id}`} className="text-sm underline text-clay-700">
					View on map
				</a>
				{canEdit && (
					<a href={`/places/${place.id}/edit`} className="text-sm underline text-clay-700">
						Edit this place
					</a>
				)}
				<BookmarkButton contentType="place" contentId={place.id} />
				<ShareButton kind="item" contentType="place" contentId={place.id} />
			</div>
			<CommentThread
				contentType="place"
				contentId={place.id}
				revalidatePathTarget={`/places/${place.id}`}
			/>
		</main>
	);
}
