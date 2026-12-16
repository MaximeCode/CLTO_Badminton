import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Clock, File, UserCircle } from 'lucide-react';
import { Hero, type HeroSlide } from '../components/Hero';
import { Seo } from '../components/Seo';
import { DEFAULT_DESCRIPTION, SITE_NAME } from '@/utils/seo';
import { getHomeHeros, getHomeSections, type HomeSectionsPayload } from '@/api/strapi/home';
import { getHomeAdherentsStats } from '@/api/home/adherentsStats';
import { readBootstrapJson } from '@/utils/buildBootstrap';
import type { Hero as HeroType } from '@/types/herosType';
import { pickMediaUrl } from '@/utils/media';

const FeaturedNews = lazy(() =>
  import('../components/FeaturedNews').then((m) => ({ default: m.FeaturedNews })),
);
const ClubStats = lazy(() =>
  import('../components/ClubStats').then((m) => ({ default: m.ClubStats })),
);
const InterclubRankings = lazy(() =>
  import('../components/InterclubRankings').then((m) => ({ default: m.InterclubRankings })),
);
const PresidentQuote = lazy(() =>
  import('../components/MotPresident').then((m) => ({ default: m.PresidentQuote })),
);
const Partners = lazy(() =>
  import('../components/Partners').then((m) => ({ default: m.Partners })),
);

const PLAYER_ACCOUNT_URL = 'https://www.gestion.cltobadminton.fr/';

const BASE_QUICK_LINKS = [
  { label: 'Nos créneaux hebdomadaires', to: '/creneaux', icon: Clock, target: '_self' },
  { label: 'Compte Joueur', to: PLAYER_ACCOUNT_URL, icon: UserCircle, target: '_blank' },
] as const;

function BelowFoldFallback() {
  return <div className="min-h-24" aria-hidden />;
}

export function HomePage() {
  const [heros, setHeros] = useState<HeroType[]>(
    () => readBootstrapJson<HeroType[]>('home-heros-bootstrap') ?? [],
  );
  const [sections, setSections] = useState<HomeSectionsPayload | null>(null);
  const [adherentsCount, setAdherentsCount] = useState<string>('…');
  const [afficherFf, setAfficherFf] = useState<{ afficher: boolean; lien: string | null }>({
    afficher: false,
    lien: null,
  });

  const homeJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'SportsClub',
      name: 'CLTO Badminton Orléans',
      alternateName: 'CLTO',
      sport: 'Badminton',
      url: window.location.origin,
      description: DEFAULT_DESCRIPTION,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Orléans',
        postalCode: '45000',
        addressCountry: 'FR',
      },
      areaServed: {
        '@type': 'City',
        name: 'Orléans',
      },
    }),
    [],
  );

  // Quick links : BASE_QUICK_LINKS + FF_QUICK_LINK si afficher_ff est true et lien_ff est non null
  const quickLinks = useMemo(() => {
    if (!afficherFf.afficher || !afficherFf.lien) return [...BASE_QUICK_LINKS];
    return [
      ...BASE_QUICK_LINKS,
      {
        label: 'Fondamentaux financiers',
        to: afficherFf.lien,
        icon: File,
        target: '_blank' as const,
      },
    ];
  }, [afficherFf.afficher, afficherFf.lien]);

  // Bootstrap build → affichage immédiat ; refresh différé pour ne pas bloquer PSI
  useEffect(() => {
    let cancelled = false;
    const hasBootstrap = (readBootstrapJson<HeroType[]>('home-heros-bootstrap') ?? []).length > 0;

    const loadHeros = () => {
      getHomeHeros()
        .then((data) => {
          if (!cancelled && data.length > 0) setHeros(data);
        })
        .catch((error) => {
          if (!hasBootstrap) console.error('[HomePage] getHomeHeros failed:', error);
        });
    };

    if (hasBootstrap) {
      if ('requestIdleCallback' in window) {
        const id = window.requestIdleCallback(loadHeros, { timeout: 5000 });
        return () => {
          cancelled = true;
          window.cancelIdleCallback(id);
        };
      }
      const timer = globalThis.setTimeout(loadHeros, 3000);
      return () => {
        cancelled = true;
        globalThis.clearTimeout(timer);
      };
    }

    loadHeros();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sections below-the-fold en parallèle (sans classements interclubs)
  useEffect(() => {
    let cancelled = false;
    getHomeSections()
      .then((data) => {
        if (!cancelled) setSections(data);
      })
      .catch((error) => {
        console.error('[HomePage] getHomeSections failed:', error);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Stats home : nombre d'adhérents + afficher_ff (via service)
  useEffect(() => {
    let cancelled = false;
    async function loadHomeAdherentsStats() {
      try {
        const { adherentsCount: count, afficher_ff, lien_ff } = await getHomeAdherentsStats();
        console.log('afficher_ff', afficher_ff);
        console.log('lien_ff', lien_ff);
        if (cancelled) return;
        setAdherentsCount(String(count));
        setAfficherFf({ afficher: afficher_ff, lien: lien_ff ?? null });
      } catch (error) {
        console.error('[HomePage] getHomeAdherentsStats failed:', error);
        if (!cancelled) setAdherentsCount('-');
      }
    }
    loadHomeAdherentsStats();
    return () => {
      cancelled = true;
    };
  }, []);

  const heroSlides: HeroSlide[] = heros.map((h) => ({
    id: h.id,
    image: pickMediaUrl(h.image, 1600) || h.image.url,
    media: h.image,
    label: h.categorie,
    title: h.titre,
    description: h.description ?? '',
    cta: h.libelle_btn,
    lien: h.lien ?? '',
  }));

  return (
    <>
      <Seo
        title={SITE_NAME}
        absoluteTitle
        description={DEFAULT_DESCRIPTION}
        jsonLd={homeJsonLd}
      />
      <Hero slides={heroSlides} />
      <div className="w-9/10 mx-auto">
        <div className="rounded-full bg-primary-accent my-4 w-9/10 md:my-8 md:w-4/5 max-w-250 mx-auto">

          <h1 className="py-2 text-center text-lg font-bold text-balance text-white md:py-3 md:text-2xl">
            Bienvenue au CLTO Badminton, le club de badminton d&apos;Orl&eacute;ans&nbsp;!
          </h1>
        </div>
        <nav
          aria-label="Accès rapide"
          className="flex flex-wrap items-center justify-center gap-2 md:gap-3"
        >
          {quickLinks.map(({ label, to, icon: Icon, target }) => (
            <Link
              key={to}
              to={to}
              target={target}
              className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-secondary-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:gap-3 md:px-6 md:py-2.5 md:text-lg"
            >
              <Icon className="size-5 shrink-0 md:size-6" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
      </div>
      {sections ? (
        <Suspense fallback={<BelowFoldFallback />}>
          <FeaturedNews articles={sections.featuredArticles} />
          <ClubStats
            initialAdherentsCount={adherentsCount}
            accueil={sections.accueil}
          />
          <InterclubRankings />
          <PresidentQuote motPresident={sections.motPresident} />
          <Partners partners={sections.partenaires} />
        </Suspense>
      ) : (
        <BelowFoldFallback />
      )}
    </>
  );
}
