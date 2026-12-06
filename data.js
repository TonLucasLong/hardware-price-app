// Sample catalog for the demo. Prices are SAMPLE figures in the range of
// 2026 Metro Manila retail, not any store's real list. The client replaces
// these with their own in the app (Items tab) or by importing a backup.
// Fields: name, cat, unit, cost (what the store pays), price (selling), aliases (Tagalog / slang search words)
window.SAMPLE_ITEMS = [
  // Cement & aggregates
  ["Portland Cement 40kg (Holcim)", "Cement & Aggregates", "bag", 238, 265, "semento cement holcim"],
  ["Portland Cement 40kg (Republic)", "Cement & Aggregates", "bag", 235, 262, "semento cement republic"],
  ["Portland Cement 40kg (Eagle)", "Cement & Aggregates", "bag", 228, 255, "semento cement eagle"],
  ["Washed Sand", "Cement & Aggregates", "cu.m", 1100, 1400, "buhangin sand"],
  ["Gravel 3/4\"", "Cement & Aggregates", "cu.m", 1300, 1600, "graba gravel bato"],
  ["Skim Coat 20kg", "Cement & Aggregates", "bag", 380, 450, "skimcoat palitada"],
  ["Tile Adhesive 25kg", "Cement & Aggregates", "bag", 280, 340, "tile adhesive pandikit tiles"],

  // Hollow blocks
  ["CHB 4\" Hollow Block", "Hollow Blocks", "pc", 12, 15, "chb hollow blocks hollowblock"],
  ["CHB 5\" Hollow Block", "Hollow Blocks", "pc", 15, 18, "chb hollow blocks hollowblock"],
  ["CHB 6\" Hollow Block", "Hollow Blocks", "pc", 20, 24, "chb hollow blocks hollowblock"],

  // Steel
  ["Deformed Bar 9mm x 6m", "Steel & Rebar", "length", 125, 145, "bakal rebar rsb kabilya"],
  ["Deformed Bar 10mm x 6m", "Steel & Rebar", "length", 165, 190, "bakal rebar rsb kabilya"],
  ["Deformed Bar 12mm x 6m", "Steel & Rebar", "length", 245, 280, "bakal rebar rsb kabilya"],
  ["Deformed Bar 16mm x 6m", "Steel & Rebar", "length", 430, 490, "bakal rebar rsb kabilya"],
  ["Tie Wire #16", "Steel & Rebar", "kg", 85, 105, "alambre tie wire"],
  ["C-Purlins 2\"x3\" x 6m", "Steel & Rebar", "length", 520, 620, "purlins purlin bakal"],
  ["Angle Bar 1\" x 6m", "Steel & Rebar", "length", 310, 370, "angle bar bakal"],

  // Wood & plywood
  ["Ordinary Plywood 1/4\" 4x8", "Wood & Plywood", "sheet", 380, 450, "plywood playwud"],
  ["Ordinary Plywood 1/2\" 4x8", "Wood & Plywood", "sheet", 620, 720, "plywood playwud"],
  ["Marine Plywood 1/4\" 4x8", "Wood & Plywood", "sheet", 520, 620, "plywood marine playwud"],
  ["Marine Plywood 3/4\" 4x8", "Wood & Plywood", "sheet", 1350, 1550, "plywood marine playwud"],
  ["Coco Lumber 2x2x10", "Wood & Plywood", "pc", 95, 120, "kahoy coco lumber niyog"],
  ["Coco Lumber 2x3x10", "Wood & Plywood", "pc", 140, 170, "kahoy coco lumber niyog"],

  // Roofing
  ["GI Corrugated Sheet Ga.26 x 8ft", "Roofing", "sheet", 380, 450, "yero roofing gi sheet"],
  ["GI Corrugated Sheet Ga.26 x 10ft", "Roofing", "sheet", 470, 560, "yero roofing gi sheet"],
  ["Umbrella Nails", "Roofing", "kg", 110, 140, "pako umbrella yero"],
  ["Roof Sealant (Vulcaseal) 1L", "Roofing", "can", 290, 350, "vulcaseal sealant tulo leak"],

  // Nails & hardware
  ["Common Nails 2\"", "Nails & Hardware", "kg", 75, 95, "pako nails"],
  ["Common Nails 3\"", "Nails & Hardware", "kg", 75, 95, "pako nails"],
  ["Common Nails 4\"", "Nails & Hardware", "kg", 75, 95, "pako nails"],
  ["Concrete Nails 1\"", "Nails & Hardware", "kg", 120, 150, "pako concrete nails"],
  ["Butt Hinges 4\" (pair)", "Nails & Hardware", "pair", 70, 95, "bisagra hinges"],
  ["Padlock 40mm", "Nails & Hardware", "pc", 180, 240, "kandado padlock"],

  // Plumbing
  ["PVC Sanitary Pipe 4\" x 3m", "Plumbing", "length", 380, 450, "tubo pvc pipe sanitary"],
  ["PVC Sanitary Pipe 2\" x 3m", "Plumbing", "length", 180, 220, "tubo pvc pipe sanitary"],
  ["PVC Water Pipe 1/2\" x 3m (blue)", "Plumbing", "length", 95, 120, "tubo pvc pipe tubig water"],
  ["PVC Elbow 4\"", "Plumbing", "pc", 55, 70, "elbow siko pvc"],
  ["Faucet 1/2\" Chrome", "Plumbing", "pc", 180, 250, "gripo faucet"],
  ["Teflon Tape", "Plumbing", "roll", 12, 20, "teflon tape"],
  ["Silicone Sealant (clear)", "Plumbing", "tube", 160, 210, "silicone sealant"],

  // Electrical
  ["THHN Wire 3.5mm²", "Electrical", "meter", 28, 36, "kawad wire thhn"],
  ["THHN Wire 2.0mm²", "Electrical", "meter", 18, 24, "kawad wire thhn"],
  ["Convenience Outlet 2-Gang", "Electrical", "pc", 85, 120, "saksakan outlet"],
  ["Wall Switch 1-Gang", "Electrical", "pc", 65, 90, "switch"],
  ["LED Bulb 9W", "Electrical", "pc", 75, 110, "ilaw bulb led"],
  ["Circuit Breaker 20A", "Electrical", "pc", 280, 350, "breaker circuit"],

  // Paint
  ["Latex Paint White 4L", "Paint", "gallon", 820, 950, "pintura paint latex"],
  ["Quick-Dry Enamel 1L", "Paint", "liter", 300, 360, "pintura paint enamel"],
  ["Paint Brush 2\"", "Paint", "pc", 45, 65, "brush pintura"],
  ["Paint Roller 7\"", "Paint", "pc", 120, 160, "roller pintura"],

  // Tools
  ["Shovel (pala)", "Tools", "pc", 280, 350, "pala shovel"],
  ["Masonry Trowel", "Tools", "pc", 120, 160, "kutsara trowel"],
  ["Measuring Tape 5m", "Tools", "pc", 120, 165, "metro tape measure"],
  ["Hacksaw Blade", "Tools", "pc", 35, 50, "lagari blade hacksaw"],
  ["Tiles 60x60 (per pc)", "Tiles", "pc", 85, 110, "tiles tisa"]
];
