import { Footer, Nav } from '@phuong/ui';
import { footer, nav, navLinks } from '@/content/profile';

export function SiteNav({
  onHome = false,
  currentPath,
}: {
  onHome?: boolean;
  currentPath?: string;
}) {
  return (
    <Nav
      logo={nav.logo}
      links={navLinks(onHome)}
      cta={nav.cta}
      logoHref={onHome ? '#' : '/'}
      activeHref={currentPath}
    />
  );
}

export function SiteFooter() {
  return <Footer left={footer.left} right={footer.right} />;
}
