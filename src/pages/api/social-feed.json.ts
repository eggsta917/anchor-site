import type { APIRoute } from 'astro';
import { buildings } from '../../data/buildings';
import { limits80, limitsYear, limitsEffective, limitsSource } from '../../data/incomeLimits';
import { getListings } from '../../lib/appfolio';

/**
 * Public, read-only facts for the social content pipeline: the same building
 * and availability information the site already shows, in one JSON document.
 * No applicant or lead data. The pipeline drafts posts only from what is here.
 */
export const prerender = false;

const ORIGIN = 'https://www.anchorrentalshawaii.com';
const abs = (p: string) => (p.startsWith('http') ? p : `${ORIGIN}${p}`);

export const GET: APIRoute = async () => {
  const listings = await getListings();
  const body = {
    generatedAt: new Date().toISOString(),
    site: ORIGIN,
    eligibility: {
      url: `${ORIGIN}/eligibility/`,
      limitsYear,
      limitsEffective,
      limitsSource,
      // 80% of area median income, by household size
      limits80,
    },
    buildings: buildings.map((b) => ({
      slug: b.slug,
      name: b.name,
      address: b.address,
      area: b.area,
      units: b.units,
      status: b.status,
      statusLabel: b.statusLabel,
      blurb: b.blurb,
      mix: b.mix ?? null,
      parking: b.parking ?? null,
      openIncome: Boolean(b.openIncome),
      features: b.features ?? [],
      url: `${ORIGIN}/buildings/${b.slug}/`,
      images: b.gallery?.length
        ? b.gallery.map((g) => ({ url: `${ORIGIN}/images/${b.slug}/${g.file}`, alt: g.alt }))
        : [{ url: `${ORIGIN}/images/${b.slug}.jpg`, alt: `${b.name} exterior` }],
    })),
    listings: listings
      // mock placeholder cards have no rent; never advertise those
      .filter((l) => l.rent > 0)
      .map((l) => ({
        id: l.id,
        building: buildings.find((b) => b.name === l.propertyName)?.slug ?? null,
        unit: l.unit,
        bedrooms: l.bedrooms,
        bathrooms: l.bathrooms,
        squareFeet: l.squareFeet,
        rent: l.rent,
        availableOn: l.availableOn,
        photos: l.photos.slice(0, 8).map((p) => ({ url: abs(p.full), alt: l.title || `${l.propertyName} home` })),
      })),
  };
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' },
  });
};
