// Contrato de entrada de la API anterior. Solo se guardan identificadores de URL.
// Los colores se resuelven siempre en el catálogo local y las URL nuevas usan el nombre actual.
const routes: Record<string, string> = {
  "algodon-aurora": "stats-ambient-gradient",
  "algodon-carbon": "stats-aura-dark",
  "algodon-eclipse": "aura-dark",
  "algodon-grafito": "stats-aura stats-calm-pink stats-jolly",
  "algodon-lino": "catppuccin-latte kanagawa-paper",
  "algodon-noche": "aura calm-pink cozy-cat jolly sakura-x submarine-flowers",
  "algodon-seda": "stats-catppuccin-latte",
  "algodon-tormenta": "ambient-gradient",
  "azafran-carbon": "stats-solarized-dark",
  "azafran-eclipse": "solarized-dark yellowdark",
  "azafran-grafito": "stats-flag-india stats-gruvbox stats-maroongold",
  "azafran-lino": "dawn-gold gruvbox-light solarized-light",
  "azafran-noche": "desert-gold flag-india gruvbox gruvbox-duo maroongold quantum-gold",
  "azafran-prisma": "dusk-gold ocean-gold rising-sun stellar-gold",
  "azafran-seda": "stats-gruvbox-light stats-solarized-light",
  "azafran-tormenta": "electric-gold retro-gold sunset-gradient",
  "cereza-eclipse": "blood-dark lunar-crimson youtube-dark",
  "cereza-grafito": "stats-rose stats-rose-pine",
  "cereza-lino": "dawn-crimson dawn-ruby pastel-ruby twilight-ruby",
  "cereza-noche": "blood crystal-crimson rose rose-pine",
  "cereza-prisma": "cyber-ruby dusk-crimson ocean-crimson stellar-crimson stellar-ruby velvet-ruby",
  "cereza-tormenta": "cosmic-crimson electric-crimson midnight-ruby neon-crimson retro-ruby",
  "ciruela-aurora": "stats-discord-old-blurple stats-midnight-purple",
  "ciruela-eclipse": "buefy-dark dark-aura violet-dark",
  "ciruela-grafito": "stats-buefy stats-omni stats-shades-of-purple stats-synthwave",
  "ciruela-lino": "twilight-violet",
  "ciruela-noche":
    "buefy desert-amethyst dracula modern-lilac modern-lilac2 omni shades-of-purple sonic-violet synthwave violet-punch",
  "ciruela-prisma": "cyber-amethyst dusk-violet ocean-amethyst ocean-violet velvet-amethyst",
  "ciruela-tormenta":
    "cosmic-violet discord-old-blurple electric-violet midnight-purple neon-violet retro-amethyst retro-violet",
  contraste: "highcontrast stats-highcontrast",
  "coral-eclipse": "lunar-coral",
  "coral-grafito": "stats-great-gatsby",
  "coral-lino": "dawn-coral pastel-coral twilight-coral",
  "coral-noche": "great-gatsby solar-coral",
  "coral-prisma": "forest-coral ocean-coral stellar-coral",
  "coral-tormenta": "cosmic-coral electric-coral retro-coral",
  "duna-eclipse": "lunar-bronze lunar-copper rust-ferris-dark",
  "duna-lino": "pastel-bronze rust-ferris-light twilight-bronze twilight-copper",
  "duna-noche": "crystal-bronze quantum-bronze quantum-copper solar-bronze sonic-copper",
  "duna-prisma": "dusk-bronze ocean-bronze stellar-bronze velvet-bronze velvet-copper",
  "duna-tormenta": "cosmic-bronze cosmic-copper midnight-bronze neon-bronze retro-copper",
  "estela-carbon": "stats-ocean-dark",
  "estela-eclipse": "black-ice iceberg ocean-dark ocean-onyx sea-dark sonic-onyx",
  "estela-grafito": "stats-calm stats-nord stats-react stats-swift",
  "estela-lino": "icegray",
  "estela-noche": "calm nord nord-aurora nordfox react sea sonic-topaz swift telegram",
  "estela-prisma": "ocean-indigo ocean-titanium oceanic-next",
  "estela-tormenta": "ocean-gradient telegram-gradient",
  "glaciar-grafito":
    "stats-algolia stats-ayu-mirage stats-bear stats-codestackr stats-gotham stats-moltack stats-noctis-minimus stats-yeblu",
  "glaciar-lino": "ayu-light dayfox meta-light",
  "glaciar-noche":
    "ads-juicy-fresh algolia ayu-mirage bear codestackr default-repocard deuteranopia-friendly-theme earth elegant gotham humoris javascript material moltack noctis-minimus terafox travelers-theme vitesse yeblu",
  "glaciar-prisma": "cyber-indigo cyber-streakglow duskfox stellar-indigo velvet-indigo",
  "glaciar-tormenta": "electric-indigo retro-indigo",
  "indigo-noche": "tokyonight",
  "iris-aurora": "stats-date-night stats-material-palenight stats-neon stats-nightowl",
  "iris-grafito": "stats-catppuccin-mocha stats-city-lights stats-kacho-ga stats-radical",
  "iris-noche": "catppuccin-macchiato catppuccin-mocha city-lights holi holi-theme kacho-ga solar-indigo",
  "iris-prisma": "stats-tokyonight",
  "iris-tormenta":
    "burnt-neon date-night material-palenight midnight-indigo neon neon-blurange neon-indigo neon-palenight nightfox nightowl",
  "mandarina-grafito": "stats-darcula stats-monokai stats-outrun stats-slateorange",
  "mandarina-lino": "pastel-amber pastel-topaz twilight-topaz",
  "mandarina-noche": "darcula desert-amber halloween horizon monokai monokai-metallian outrun slateorange",
  "mandarina-prisma": "cyber-topaz stellar-amber velvet-topaz",
  "mandarina-tormenta": "cosmic-amber cosmic-topaz electric-amber retro-amber retro-topaz",
  "marea-tormenta": "tokyonight-duo",
  "opalo-carbon": "stats-chartreuse-dark stats-vue-dark",
  "opalo-eclipse":
    "android-dark chartreuse-dark everforest-dark lunar-emerald lunar-jade vue-dark whatsapp-dark whatsapp-dark2",
  "opalo-grafito": "stats-merko stats-vue",
  "opalo-lino":
    "dawn-emerald dawn-jade everforest-light hacker-inverted pastel-emerald pastel-jade twilight-jade whatsapp-light whatsapp-light2",
  "opalo-noche":
    "crystal-emerald crystal-jade desert-jade garden github-green-purple green-nur hacker leafy merko soft-green sonic-emerald sonic-jade taiga vue",
  "opalo-prisma":
    "cyber-emerald cyber-jade forest-copper forest-crimson forest-emerald forest-indigo forest-jade forest-platinum forest-ruby forest-topaz forest-violet ocean-emerald stellar-jade velvet-emerald velvet-jade",
  "opalo-tormenta":
    "cosmic-emerald cosmic-jade electric-emerald electric-jade midnight-jade neon-emerald neon-jade",
  orbita: "default",
  pulso: "radical",
  tinta: "dark stats-default",
  "titanio-carbon": "stats-dark stats-one-dark-pro stats-onedark stats-vision-friendly-dark",
  "titanio-eclipse":
    "carbonfox crystal-onyx dark-minimalist dark-smoky desert-onyx dusk-onyx git-dark java-dark javascript-dark lunar-onyx meta-dark one-dark-pro onedark onedark-duo python-dark solar-onyx stellar-onyx vision-friendly-dark",
  "titanio-grafito": "stats-panda",
  "titanio-lino": "graywhite pastel-onyx twilight-onyx",
  "titanio-noche": "crystal-titanium navy-gear panda",
  "titanio-prisma": "stellar-titanium",
  "titanio-seda": "stats-graywhite",
  "titanio-tormenta": "cosmic-onyx cosmic-titanium electric-titanium midnight-titanium neon-dark retro-onyx",
  transparente:
    "shadow-blue shadow-brown shadow-green shadow-orange shadow-purple shadow-red stats-shadow-blue stats-shadow-green stats-shadow-red stats-transparent transparent",
  "trigo-carbon": "stats-apprentice",
  "trigo-eclipse": "apprentice lunar-pearl lunar-platinum",
  "trigo-lino":
    "dawn-amber dawn-indigo dawn-onyx dawn-platinum dawn-silver dawnfox pastel-platinum twilight-pearl twilight-platinum twilight-quartz twilight-silver",
  "trigo-noche":
    "catppuccin-frappe crystal-pearl crystal-platinum desert-silver quantum-platinum quantum-silver solar-platinum solar-quartz solar-silver sonic-platinum sonic-quartz",
  "trigo-prisma":
    "cyber-platinum cyber-quartz cyber-silver dusk-pearl dusk-platinum dusk-quartz dusk-silver ocean-quartz stellar-pearl stellar-platinum stellar-quartz stellar-silver velvet-pearl velvet-silver",
  "trigo-tormenta":
    "cosmic-pearl cosmic-platinum electric-platinum electric-quartz neon-pearl neon-platinum retro-platinum retro-silver",
  "violeta-grafito": "stats-dracula",
  "zafiro-carbon": "stats-github-dark stats-github-dark-dimmed",
  "zafiro-eclipse": "github-dark-blue github-dark-dimmed lunar-sapphire microsoft-dark windows-dark",
  "zafiro-grafito": "stats-blue-green stats-blue-navy stats-blueberry stats-cobalt stats-cobalt2",
  "zafiro-lino": "dawn-sapphire twilight-sapphire",
  "zafiro-nebulosa": "stats-prussian",
  "zafiro-nieve": "github-light",
  "zafiro-noche":
    "blue-green blue-navy blueberry blueberry-duo blux cobalt cobalt2 crystal-sapphire deepblue microsoft sonic-sapphire",
  "zafiro-porcelana": "white",
  "zafiro-prisma": "cyber-sapphire dusk-sapphire forest-sapphire prussian velvet-sapphire",
  "zafiro-sombra": "github-dark",
  "zafiro-tormenta": "cosmic-sapphire electric-sapphire midnight-sapphire retro-sapphire",
}

export const aliases = new Map<string, string[]>()
const destinations = new Map<string, string>()
for (const [target, ids] of Object.entries(routes)) {
  const group = ids.split(" ")
  aliases.set(target, group)
  for (const id of group) destinations.set(id, target)
}
export function resolveTheme(input: string) {
  const id = input.toLowerCase().replaceAll("_", "-")
  return destinations.get(id) ?? id
}
