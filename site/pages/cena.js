(() => {
  const stage = document.querySelector('.cena-stage');
  const frames = Array.from(stage.querySelectorAll('figure'));
  const controls = stage.querySelector('.cena-controls');
  let frame = 0;
  function turn(step) {
    frames[frame].hidden = true;
    frame = (frame + step + frames.length) % frames.length;
    frames[frame].hidden = false;
    controls.querySelector('span').textContent = [frame + 1, frames.length]
      .map((i) => String(i).padStart(2, '0'))
      .join(' / ');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      frames[frame].animate([{ opacity: 0.45 }, { opacity: 1 }], { duration: 340 });
    }
  }
  controls.hidden = false;
  controls.querySelector('.previous').addEventListener('click', () => turn(-1));
  controls.querySelector('.next').addEventListener('click', () => turn(1));
  stage.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') turn(-1);
    if (event.key === 'ArrowRight') turn(1);
  });
  let start;
  stage.addEventListener('pointerdown', (e) => {
    start = e.isPrimary && e.target.matches('img') ? e : null;
  });
  stage.addEventListener('pointercancel', () => {
    start = null;
  });
  stage.addEventListener('pointerup', (e) => {
    if (!start || e.pointerId !== start.pointerId) return;
    const dx = e.clientX - start.clientX,
      dy = e.clientY - start.clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) turn(dx < 0 ? 1 : -1);
    start = null;
  });
  stage.addEventListener('dragstart', (e) => {
    if (e.target.matches('img')) e.preventDefault();
  });
  const section = document.querySelector('#convite');
  const guest = section.querySelector('#cena-guest');
  const canvas = section.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const status = section.querySelector('.cena-status');
  const fallback = section.querySelector('textarea');
  const instagram = document.querySelector('.cena-actions a').href;
  const venue = document.querySelector('#aonde').textContent.trim().replace(/\s+/g, ' ');
  const city = document.querySelector('#cena-city').textContent.trim();
  const address = document.querySelector('#cena-address').textContent.trim();
  const directions = document.querySelector('#cena-map').href;
  const name = () => guest.value.trim().replace(/\s+/g, ' ');
  // O convite inteiro é composto aqui. As ilustrações ficam embutidas para
  // que o PNG possa ser exportado pelo navegador até em uma cópia offline.
  const mark = new Image();
  const vector = document.querySelector('#cena-name svg');
  mark.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(vector.outerHTML);
  const street = document.querySelector('#cena-rua');
  const brush = document.querySelector('#cena-comigo');
  const dust = new Image();
  const mask = getComputedStyle(section)
    .getPropertyValue('--tinta')
    .match(/data:image[^"')]+/);
  if (mask) dust.src = mask[0];

  const paper = '#f9f9f7',
    ink = '#080808';
  const layout = () => section.querySelector('input[name="formato"]:checked').value;
  const base = document.createElement('canvas');
  const layer = base.getContext('2d');
  let baseKey;
  // A granulação e os rasgos permanecem no lugar enquanto a pessoa digita.
  function randomSource() {
    let current = 718;
    return () => (current = (current * 16807) % 2147483647) / 2147483647;
  }
  function strip(c, x, y, width, height, angle, color) {
    const random = randomSource();
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = color;
    c.beginPath();
    const half = width / 2,
      top = -height / 2;
    c.moveTo(-half, top);
    for (const side of [-1, 1]) {
      for (let i = 0; i < width; i += 2 + random() * 5) {
        const wobble = 3 * Math.sin(i / 61) + 1.6 * Math.cos(i / 27) + random() * 4;
        c.lineTo(side * (half - i), side * (height / 2 + wobble));
      }
      for (let j = 0; j < height; j += 2) c.lineTo(-side * (half - random() * 9), side * (height / 2 - j));
    }
    c.closePath();
    c.fill();
    c.restore();
  }
  function star(c, x, y, size, color) {
    c.save();
    c.fillStyle = color;
    c.translate(x, y);
    c.scale(size / 50, size / 50);
    c.fill(new Path2D('M0 -32 Q3 -2 28 0 Q3 3 0 32 Q-3 4 -28 0 Q-3 -2 0 -32'));
    c.restore();
  }
  // Recria o fundo somente ao mudar de formato ou de cor.
  function background(light, story) {
    base.width = 1080;
    base.height = story ? 1920 : 1350;
    const offset = story ? 285 : 0;
    const fg = light ? ink : paper;
    const bg = light ? paper : ink;
    layer.fillStyle = ink;
    layer.fillRect(0, 0, 1080, base.height);
    if (story) {
      layer.save();
      layer.fillStyle = bg;
      layer.fillRect(0, 0, 1080, 520);
      layer.translate(540, 960);
      layer.rotate(-0.099);
      layer.textAlign = 'center';
      layer.font = '400 144px Anton, sans-serif';
      layer.lineWidth = 2;
      for (const y of [-858, -704, 822, 976]) {
        layer.strokeStyle = y > 0 ? '#ffffff5e' : light ? '#08080858' : '#ffffff60';
        layer.strokeText('A CENA É CRISTO   A CENA É CRISTO   A CENA É CRISTO', 0, y);
      }
      layer.restore();
    }
    layer.save();
    layer.translate(0, offset);
    if (story) {
      strip(layer, 540, 675, 1400, 1365, -0.04, paper);
      strip(layer, 540, 675, 1250, 1352, 0.02, '#777');
      strip(layer, 540, 675, 1360, 1334, -0.04, bg);
      layer.beginPath();
      layer.moveTo(0, 22);
      layer.lineTo(1080, -20);
      layer.lineTo(1080, 1326);
      layer.lineTo(0, 1367);
      layer.closePath();
      layer.clip();
    }
    if (street.naturalWidth) layer.drawImage(street, 0, story ? -25 : 0, 1080, story ? 1400 : 1350);
    if (light) {
      // Outra impressão da mesma arte, com um recorte de papel por cima da fotografia.
      strip(layer, 540, 256, 1240, 924, -0.045, '#999');
      strip(layer, 540, 220, 1230, 965, -0.058, paper);
      const fade = layer.createLinearGradient(0, 0, 0, 160);
      fade.addColorStop(0, '#0002');
      fade.addColorStop(1, '#0000');
      layer.fillStyle = fade;
      layer.fillRect(0, 0, 1080, 160);
      for (const x of [0, 1080]) {
        layer.save();
        layer.translate(x, 0);
        layer.scale(x ? -1 : 1, 1);
        layer.beginPath();
        layer.moveTo(0, 95);
        layer.lineTo(43, 113);
        layer.lineTo(131, 663);
        layer.lineTo(96, 760);
        layer.lineTo(0, 760);
        layer.closePath();
        layer.clip();
        if (street.naturalWidth) layer.drawImage(street, 0, 0, 1080, 1350);
        layer.restore();
      }
    }
    const fade = layer.createLinearGradient(0, 1000, 0, 1335);
    fade.addColorStop(0, '#0000');
    fade.addColorStop(0.46, '#000d');
    fade.addColorStop(1, '#000f');
    layer.fillStyle = fade;
    layer.fillRect(0, 1000, 1080, 385);
    layer.textAlign = 'center';
    layer.fillStyle = fg;
    layer.font = '900 29px "DM Sans", sans-serif';
    layer.letterSpacing = '3px';
    layer.fillText('VOCÊ É A CENA. E A CENA É CRISTO!', 540, 82, 676);
    star(layer, 153, 71, 32, fg);
    star(layer, 926, 71, 32, fg);
    layer.letterSpacing = '1px';
    layer.fillStyle = paper;
    layer.font = '400 54px Anton, sans-serif';
    layer.fillText((venue + '    /    ' + city).toLocaleUpperCase('pt-BR'), 540, 1158, 930);
    layer.letterSpacing = '0px';
    layer.font = '800 44px "DM Sans", sans-serif';
    layer.fillText(address, 540, 1225, 950);
    layer.letterSpacing = '1px';
    layer.font = '800 39px "DM Sans", sans-serif';
    layer.fillText('@acenaecristo', 540, 1294);
    layer.fillRect(215, 1279, 129, 2);
    layer.fillRect(736, 1279, 129, 2);
    layer.restore();

    layer.save();
    layer.globalAlpha = 0.09;
    layer.fillStyle = layer.createPattern(grain, 'repeat');
    layer.fillRect(0, 0, base.width, base.height);
    layer.restore();
  }
  // Um grão pequeno e repetível evita ler milhões de pixels ao trocar o fundo.
  const grain = document.createElement('canvas');
  grain.width = grain.height = 250;
  const grainContext = grain.getContext('2d');
  const noise = grainContext.createImageData(grain.width, grain.height);
  const roll = randomSource();
  for (let i = 0; i < noise.data.length; i += 4) {
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = roll() * 255;
    noise.data[i + 3] = 255;
  }
  grainContext.putImageData(noise, 0, 0);
  function printLogo(light, hasName) {
    const width = hasName ? 600 : 643;
    const height = (width * mark.naturalHeight) / mark.naturalWidth;
    const art = document.createElement('canvas');
    art.width = width;
    art.height = Math.ceil(height);
    const print = art.getContext('2d');
    print.drawImage(mark, 0, 0, width, height);
    print.globalCompositeOperation = 'source-in';
    print.fillStyle = light ? ink : paper;
    print.fillRect(0, 0, width, height);
    if (dust.naturalWidth) {
      print.globalCompositeOperation = 'destination-in';
      print.fillStyle = print.createPattern(dust, 'repeat');
      print.fillRect(0, 0, width, height);
    }
    return art;
  }
  const logos = new Map();
  function render() {
    const light = section.querySelector('input[name="fundo"]:checked').value === 'branco';
    const story = layout() === 'stories';
    const guestText = name();
    const title = guestText ? guestText + ', vem comigo?' : 'Vem comigo?';
    const tone = light ? ink : paper;
    const key = layout() + light;
    if (baseKey !== key) {
      background(light, story);
      baseKey = key;
      canvas.height = base.height;
      section.querySelector('.cena-card').classList.toggle('story-shape', story);
    }
    ctx.drawImage(base, 0, 0);
    ctx.save();
    ctx.translate(0, story ? 285 : 0);
    ctx.textAlign = 'center';
    if (mark.naturalWidth) {
      const id = String(light) + Boolean(guestText);
      if (!logos.has(id)) logos.set(id, printLogo(light, Boolean(guestText)));
      const logo = logos.get(id);
      ctx.drawImage(logo, 540 - logo.width / 2, guestText ? 110 : 118);
    } else {
      ctx.fillStyle = tone;
      ctx.font = '400 198px Anton,sans-serif';
      ctx.fillText('A CENA É', 540, 327, 728);
      ctx.fillText('CRISTO', 540, 552, 728);
    }
    if (guestText) {
      const tag = guestText.toLocaleUpperCase('pt-BR') + ',';
      ctx.font = '1000 63px "DM Sans",sans-serif';
      const width = Math.min(852, ctx.measureText(tag).width + 96);
      strip(ctx, 540, 671, width + 10, 98, -0.054, light ? paper : ink);
      strip(ctx, 540, 671, width, 88, -0.054, tone);
      ctx.save();
      ctx.translate(540, 671);
      ctx.rotate(-0.054);
      ctx.fillStyle = light ? paper : ink;
      ctx.fillText(tag, 0, 21, width - 70);
      ctx.restore();
    }
    ctx.translate(534, guestText ? 823 : 802);
    ctx.rotate(-0.046);
    if (brush.naturalWidth) {
      const w = guestText ? 743 : 764,
        h = (w * brush.naturalHeight) / brush.naturalWidth;
      ctx.drawImage(brush, -w / 2, -h / 2, w, h);
    } else {
      ctx.font = '400 110px Anton, sans-serif';
      ctx.fillStyle = paper;
      ctx.fillText('VEM COMIGO?', 0, 42);
    }
    ctx.restore();
    canvas.setAttribute(
      'aria-label',
      title +
        ' A Cena é Cristo na ' +
        venue +
        ', ' +
        address +
        ', ' +
        city +
        '. Confira a agenda em @acenaecristo.',
    );
    status.textContent = '';
    fallback.hidden = true;
  }
  const download = section.querySelector('[data-cena-download]');
  download.addEventListener('click', () => {
    try {
      const link = document.createElement('a');
      link.download = 'a-cena-e-cristo-' + layout() + '.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      status.textContent = 'Não foi possível baixar a imagem. Experimente copiar a mensagem.';
    }
  });
  section.querySelector('[data-cena-copy]').addEventListener('click', async () => {
    const intro = name() ? name() + ', vem comigo?' : 'Vem comigo?';
    const text = [
      intro,
      'A Cena é Cristo acontece na ' + venue + '.\n' + address + ', ' + city,
      'Como chegar\n' + directions,
      'Confira a data e o horário\n' + instagram,
    ].join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      fallback.hidden = true;
      status.textContent = 'Convite copiado com endereço, mapa e Instagram!';
    } catch {
      status.textContent = 'Selecione e copie a mensagem abaixo.';
      fallback.hidden = false;
      fallback.value = text;
      fallback.focus();
      fallback.select();
    }
  });
  section.addEventListener('input', render);

  Promise.allSettled([
    document.fonts.load('900 64px "DM Sans"'),
    document.fonts.load('600 44px "DM Sans"'),
    document.fonts.load('400 54px Anton'),
    mark.decode(),
    street.decode(),
    brush.decode(),
    dust.decode(),
  ]).then(() => {
    render();
    section.hidden = false;
    stage.querySelector('.cena-stamp').hidden = false;
    if (location.hash === '#convite') section.scrollIntoView({ behavior: 'instant' });
  });
})();
