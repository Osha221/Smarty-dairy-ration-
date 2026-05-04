export function estimateFeed(name: string) {
  const n = name.toLowerCase().trim();

  let category: "energy" | "protein" | "roughage" | "byproduct" = "byproduct";

  if (n.includes("corn") || n.includes("barley") || n.includes("grain") || n.includes("ذرة") || n.includes("ذره") || n.includes("شعير") || n.includes("غلة") || n.includes("نشويات") || n.includes("قمح") || n.includes("بلح")) {
    category = "energy";
  } else if (n.includes("soy") || n.includes("meal") || n.includes("cotton") || n.includes("كسب") || n.includes("صويا") || n.includes("جلوتين") || n.includes("بروتين") || n.includes("مستخلص")) {
    category = "protein";
  } else if (n.includes("straw") || n.includes("hay") || n.includes("berseem") || n.includes("قش") || n.includes("تبن") || n.includes("دريس") || n.includes("سيلاج") || n.includes("برسيم") || n.includes("حجازي") || n.includes("عرش")) {
    category = "roughage";
  }

  const base = {
    energy: { cp: [8, 12], me: [2.8, 3.2], ndf: [10, 25], price: 11 },
    protein: { cp: [30, 50], me: [2.5, 3.0], ndf: [12, 25], price: 25 },
    roughage: { cp: [3, 10], me: [1.4, 2.2], ndf: [40, 75], price: 2 },
    byproduct: { cp: [10, 25], me: [2.0, 2.8], ndf: [25, 50], price: 6 },
  };

  const b = base[category];

  const avg = (x: number[]) => (x[0] + x[1]) / 2;

  return {
    name,
    cp: avg(b.cp),
    cp_range: `${b.cp[0]}–${b.cp[1]}`,
    me: avg(b.me),
    me_range: `${b.me[0]}–${b.me[1]}`,
    ndf: avg(b.ndf),
    ndf_range: `${b.ndf[0]}–${b.ndf[1]}`,
    dm: 88,
    price: b.price,
    confidence: 75,
    basis: `تصنيف تقديري للفئة [${category === 'energy' ? 'نشويات وطاقة' : category === 'protein' ? 'محتوى بروتيني' : category === 'roughage' ? 'مواد مالئة' : 'مخلفات فرعية'}] (ليس تحليل معملي دقيق).`,
  };
}
