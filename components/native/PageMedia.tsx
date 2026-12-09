import type { NativeRouteProps } from "./registry";

type PlanMedia = NonNullable<NativeRouteProps["config"]["assetPlan"]>[number];

/** The page-media entry the asset plan binds to this route and section. */
export function pageMedia(
  config: NativeRouteProps["config"],
  route: string,
  sectionId: string | null,
  role: PlanMedia["role"] = "section-media",
): PlanMedia | undefined {
  return (config.assetPlan ?? []).find(
    (m) =>
      m.route === route &&
      m.role === role &&
      (m.sectionId ?? null) === sectionId &&
      m.path.startsWith("/images/"),
  );
}

export function MediaFigure({
  media,
  variant,
}: {
  media: PlanMedia | undefined;
  variant: "band" | "full" | "side" | "small";
}) {
  if (!media) return null;
  return (
    <figure className={`section-media media-${variant}`}>
      <img src={media.path} alt={media.alt} loading="lazy" />
      {media.caption ? <figcaption>{media.caption}</figcaption> : null}
    </figure>
  );
}
