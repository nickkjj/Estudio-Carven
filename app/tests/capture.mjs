import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
await mkdir("test-results", { recursive: true });
await mkdir("public/skull", { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--disable-gpu-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  page.on("pageerror", (e) => console.error(e));
  await page.goto("http://127.0.0.1:5173/");
  const canvas = page.locator(".preview canvas");
  await canvas.waitFor({ timeout: 10000 });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "test-results/home-v2.png" });
  await page.addStyleTag({
    content:
      ".preview .scene{width:480px;height:480px;margin:auto}html,body,#root,main,section,aside,.preview{background:transparent!important;border-color:transparent!important}",
  });
  const capture = async (name) => {
    await page.waitForTimeout(150);
    const png = await canvas.screenshot({
      path: "test-results/" + name + ".png",
      omitBackground: true,
    });
    return "data:image/png;base64," + png.toString("base64");
  };
  const base = await capture("base");
  if (process.argv.includes("--export")) {
    for (const [name, service] of Object.entries({
      base: "",
      hair: "Cabelo",
      beard: "Barba",
      edge: "Acabamento (Pezinho)",
      brows: "Sobrancelhas",
      design: "Desenhos",
    })) {
      const option = page
        .locator(".service-option")
        .filter({ has: page.getByText(service, { exact: true }) });
      if (service) await option.click();
      const selected = service ? await capture(name) : base;
      const webp = await page.evaluate(
        async ({ base, selected }) => {
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = 480;
          const ctx = canvas.getContext("2d");
          async function pixels(src) {
            const image = new Image();
            image.src = src;
            await image.decode();
            ctx.clearRect(0, 0, 480, 480);
            ctx.drawImage(image, 0, 0);
            return ctx.getImageData(0, 0, 480, 480);
          }
          const original = await pixels(base),
            painted = await pixels(selected);
          if (base !== selected) {
            const a = original.data,
              b = painted.data;
            for (let i = 0; i < a.length; i += 4)
              if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) < 8)
                b[i + 3] = 0;
            ctx.putImageData(painted, 0, 0);
          }
          return canvas.toDataURL("image/webp", 0.92).split(",")[1];
        },
        { base, selected },
      );
      await writeFile(
        "public/skull/" + name + ".webp",
        Buffer.from(webp, "base64"),
      );
      if (service) await option.click();
    }
  }
  for (const label of ["Frente", "Lado", "Costas"]) {
    await page.getByRole("button", { name: label, exact: true }).click();
    await capture(label);
  }
} finally {
  await browser.close();
}
