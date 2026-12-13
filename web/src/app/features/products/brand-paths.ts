/** Canonical routes for the brand names used across the Figma catalog and menus. */
export const BRAND_LINKS = [
  { slug: 'behterashan', name: 'بهتراشان', aliases: [] },
  { slug: 'newpipe', name: 'نیوپایپ', aliases: [] },
  { slug: 'azin', name: 'آذین', aliases: [] },
  { slug: 'superpipe', name: 'سوپرپایپ', aliases: [] },
  { slug: 'multipipe', name: 'مولتی پایپ', aliases: [] },
  { slug: 'newflex', name: 'نیوفلکس', aliases: [] },
  { slug: 'golpayegan', name: 'گلپایگان', aliases: [] },
  { slug: 'vinoplastic', name: 'وینو پلاستیک', aliases: ["وینو","وینوپلاستیک"] },
  { slug: 'poliran-silent', name: 'پلی‌ران سایلنت', aliases: ["پلیران سایلنت"] },
  { slug: 'poliran-protect', name: 'پلی‌ران پروتکت', aliases: ["پلیران پروتکت"] },
  { slug: 'shahrab', name: 'شهراب', aliases: [] },
  { slug: 'pars-zayandeh-rood', name: 'پارس زنده رود', aliases: ["پارس زنده‌رود"] },
  { slug: 'tupy', name: 'برزیل (TUPY)', aliases: ["برزیل TUPY"] },
  { slug: 'mac', name: 'مک (MAC)', aliases: ["مک"] },
  { slug: 'benkan', name: 'بنکن', aliases: [] },
  { slug: 'iran-etesal', name: 'ایران اتصال', aliases: [] },
  { slug: 'rayan', name: 'رایان', aliases: [] },
  { slug: 'gsp', name: 'جی‌اس‌پی (GSP)', aliases: ["GSP"] },
  { slug: 'nts', name: 'ان‌تی‌اس (NTS)', aliases: ["NTS"] },
  { slug: 'mirab', name: 'میراب', aliases: [] },
  { slug: 'farab', name: 'فاراب', aliases: [] },
  { slug: 'vag-omid-golestan', name: 'وگ امید گلستان', aliases: [] },
  { slug: 'kiz-iran', name: 'کیز ایران', aliases: ["کیزیران","کیتز ایران"] },
  { slug: 'cim-italy', name: 'سیم ایتالیا', aliases: [] },
  { slug: 'pintas', name: 'پینتاش', aliases: [] },
  { slug: 'vinoplastic-hydropool', name: 'وینو هیدروپول', aliases: [] },
  { slug: 'samin', name: 'سامین', aliases: [] },
  { slug: 'poliran-general', name: 'پلی‌ران جنرال', aliases: ['پلی‌ران'] },
] as const;

export function brandPath(name: string): string {
  const match = BRAND_LINKS.find((brand) => brand.name === name || brand.aliases.some((alias) => alias === name));
  return match ? '/brands/' + match.slug : '/brands';
}
