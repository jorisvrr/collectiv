import type { Metadata } from 'next';
import { Experience } from '@/components/Experience';
import { Corners, Header } from '@/components/layout/Header';
import { Layers } from '@/components/layout/Layers';
import { Footer } from '@/components/sections/footer/Footer';
import { Hero } from '@/components/sections/hero/Hero';
import { Invitation } from '@/components/sections/invitation/Invitation';
import { LargeText } from '@/components/sections/large-text/LargeText';
import { Letter } from '@/components/sections/letter/Letter';
import { Members } from '@/components/sections/members/Members';
import { Membership } from '@/components/sections/membership/Membership';
import { News } from '@/components/sections/news/News';
import { Questions } from '@/components/sections/questions/Questions';
import { Situation } from '@/components/sections/situation/Situation';
import { Timeline } from '@/components/sections/timeline/Timeline';
import { SkipLink } from '@/components/ui/SkipLink';
import { site } from '@/config/site';

export const metadata: Metadata = { alternates: { canonical: '/' } };

/** membership.domain: one page. The order is approved (D-91). */
export default function MembershipPage() {
  const { sections } = site;
  return (
    <Experience>
      <SkipLink />
      <Layers />
      <Header />
      <main>
        <Corners />
        <Hero />
        <Membership />
        <Situation />
        <Timeline />
        <LargeText />
        {sections.members && <Members />}
        {sections.news && <News />}
        {sections.letter && <Letter />}
        <Invitation />
        {sections.questions && <Questions />}
      </main>
      <Footer />
    </Experience>
  );
}
