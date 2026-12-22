import { Postmarked, type PostmarkedProps } from "@/components/ui/postmarked";

export default function PostmarkedDemo(props: Partial<PostmarkedProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-5 sm:p-10">
      <Postmarked title="A letter from the coast, every other Sunday" text="What washed up, what is in season, and one long walk worth taking. Nothing is for sale." stamp="/art/tide.webp" place="North Pier" onJoin={() => new Promise((done) => setTimeout(done, 600))} {...props} />
    </div>
  );
}
