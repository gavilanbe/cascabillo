// Talismanes de corteza y cuaderno de campo (bestiario con las notas de La Marcescente).

export const MAX_EQUIP = 3;

export const TALISMANS = [
  {
    id: 'resina',
    name: 'Resina elástica',
    col: [0.95, 0.72, 0.22],
    desc: 'Giras más cerrado en bola y la peonza se aprieta el doble de rápido.',
    hint: 'Premio de Tío Ovillo en La Hondonada',
  },
  {
    id: 'espora',
    name: 'Espora ligera',
    col: [0.88, 0.96, 0.85],
    desc: 'Planeas aún más suave y los soplillos te elevan con el doble de brío.',
    hint: 'En lo alto de Las Ramas Bajas',
  },
  {
    id: 'pua',
    name: 'Púa de zarza',
    col: [0.78, 0.26, 0.38],
    desc: 'La parada justa devuelve 2 de daño y sacude alrededor.',
    hint: 'Detrás de la cascada del Claro',
  },
  {
    id: 'savia',
    name: 'Savia tibia',
    col: [0.35, 0.88, 0.72],
    desc: 'Fuera de combate recuperas aliento poco a poco y la savia cunde más.',
    hint: 'Escondido en El Musgal',
  },
  {
    id: 'hilo',
    name: 'Hilo tenso',
    col: [0.82, 0.86, 0.98],
    desc: 'La sámara vuela más lejos y recoge rocío y savia a su paso.',
    hint: 'En la tienda de Don Sapo',
  },
  {
    id: 'lagrima',
    name: 'Lágrima seca',
    col: [1.0, 0.56, 0.16],
    desc: 'El vendaval y el golpe en caída alcanzan mucho más y hacen más daño.',
    hint: 'En el fondo de Las Raíces Hundidas',
  },
];

function syncHilo(f) {
  if (f.t_hilo && !f._hiloEq) {
    f._hiloEq = 1;
    const eq = f.eq || (f.eq = []);
    if (!eq.includes('hilo') && eq.length < MAX_EQUIP) eq.push('hilo');
  }
}

export function hasTal(save, id) {
  const f = save && save.flags;
  if (!f) return false;
  if (id === 'hilo') syncHilo(f);
  return (f.eq || []).includes(id);
}

export function unlockTal(save, id) {
  const f = save.flags || (save.flags = {});
  f['t_' + id] = 1;
  if (id === 'hilo') f._hiloEq = 1;
  const eq = f.eq || (f.eq = []);
  if (!eq.includes(id) && eq.length < MAX_EQUIP) {
    eq.push(id);
    return true;
  }
  return false;
}

export function toggleTal(save, id) {
  const f = save.flags || (save.flags = {});
  if (id === 'hilo') syncHilo(f);
  const eq = f.eq || (f.eq = []);
  const i = eq.indexOf(id);
  if (i >= 0) {
    eq.splice(i, 1);
    return 'off';
  }
  if (eq.length >= MAX_EQUIP) return 'full';
  eq.push(id);
  return 'on';
}

// Cuaderno del bosque: enemigos, jefes y vecinos vistos por los ojos secos de La Marcescente.
export const BESTIARY = [
  // Enemigos
  {
    id: 'weevil',
    name: 'Gorgojo',
    group: 'Enemigo',
    title: 'Barrenador de bellotas',
    note: 'La helada los trajo a mi rama. Antes de embestir arañan el suelo y levantan la trompa. Es el momento de calarte el sombrero.',
  },
  {
    id: 'wasp',
    name: 'Avispilla',
    group: 'Enemigo',
    title: 'Aguijón de paso',
    note: 'Nos rondaba en verano para robarnos el rocío. Cuando deja de dar vueltas y apunta el aguijón, échate a un lado.',
  },
  {
    id: 'gall',
    name: 'Agalla',
    group: 'Enemigo',
    title: 'Pregonera del robledal',
    note: 'Se entera de todo porque nunca se mueve. Hincha los carrillos y escupe tanino. Con el sombrero puedes devolverle el chisme.',
  },
  {
    id: 'pillbug',
    name: 'Bicho Bola',
    group: 'Enemigo',
    title: 'Armadura con patas',
    note: 'Todos aprendieron en la cuesta de Ovillo. Mi filo resbala en esas placas azules. ¡Dales la vuelta cuando vengan rodando!',
  },
  {
    id: 'spider',
    name: 'Araña colgante',
    group: 'Enemigo',
    title: 'Hiladora de techo',
    note: 'Malva le pedía hilo para medir el valle. Le dio tres palmos. Si le cortas el hilo con la sámara, baja de golpe.',
  },
  {
    id: 'sapgall',
    name: 'Agalla de savia',
    group: 'Enemigo',
    title: 'Odre de resina',
    note: 'Su hermana escupe tanino. Esta deja savia azul pegada a las botas. El vendaval limpia el suelo y de paso me despeina.',
  },
  {
    id: 'burrower',
    name: 'Gorgojo zapador',
    group: 'Enemigo',
    title: 'Topo de galería',
    note: 'Lleva una seta en la cabeza para hacerse pasar por merienda. Si ves moverse la tierra, salta y déjate caer de punta.',
  },
  {
    id: 'centipede',
    name: 'Ciempiés de corteza',
    group: 'Enemigo',
    title: 'Desfile de uno solo',
    note: 'Tomillo se dormía contándole las botas. Tiene la frente blindada. Dale de lado o párale los pies con la sámara.',
  },
  // Jefes
  {
    id: 'bigbug',
    name: 'Antón, el Bicho Bola',
    group: 'Jefe',
    title: 'Portero de la Madriguera',
    note: 'Por las sobras de Balanina, el sobrino de Ovillo se volvió portero. Aún frena con la pared. Justo entonces enseña la barriga.',
  },
  {
    id: 'stag',
    name: 'El Ciervo Volante',
    group: 'Jefe',
    title: 'Señor de las Raíces',
    note: 'Ya guardaba estas raíces cuando yo era un brote. Deja que se estrelle y ve por detrás. Si te encierra en savia, sopla.',
  },
  {
    id: 'boss',
    name: 'La Gran Balanina',
    group: 'Jefe',
    title: 'Madre de gorgojos',
    note: 'Entre un golpe y el siguiente la vi parar la oreja. Contaba a sus crías, igual que la Encina. La gota del lomo es su punto débil.',
  },
  // Vecinos
  {
    id: 'snail',
    name: 'Doña Calma',
    group: 'Vecino',
    title: 'Vecina de paso lento',
    note: 'Lleva la casa a cuestas y la memoria a rastras. Tarda una semana en cruzar el Claro, pero siempre sabe hacia dónde sopla.',
  },
  {
    id: 'shroom',
    name: 'Níscalo',
    group: 'Vecino',
    title: 'Mercader de rocío',
    note: 'Brotó de la humedad y huele el negocio a tres raíces de distancia. No se fía ni del otoño, pero su piedra de afilar merece la pena.',
  },
  {
    id: 'ovillo',
    name: 'Tío Ovillo',
    group: 'Vecino',
    title: 'Maestro de la cuesta',
    note: 'Boina ladeada, bigote blanco y más orgullo que velocidad. Dice que inventó lo de rodar; yo digo que las piedras ya lo hacían antes.',
  },
  {
    id: 'vilano',
    name: 'Vilano',
    group: 'Vecino',
    title: 'Semilla de paso',
    note: 'Lleva tres otoños prometiendo que el viento se lo lleva mañana. No llega lejos, pero de caer despacio sabe casi tanto como yo.',
  },
  {
    id: 'toad',
    name: 'Don Sapo',
    group: 'Vecino',
    title: 'Tendero de la Charca',
    note: 'Papada grande y precios redondos. Dice que no le fía a nadie, aunque te regala un vendaval antes de cobrarte el rocío.',
  },
  {
    id: 'urraca',
    name: 'Doña Brillos',
    group: 'Vecino',
    title: 'Tasadora de brillos',
    note: 'Todo lo que reluce le parece poco y todo lo demás le sobra. Si le traes todos los piñones dorados hasta se le escapa un cumplido.',
  },
  {
    id: 'jay',
    name: 'El Arrendajo',
    group: 'Vecino',
    title: 'Jardinero olvidadizo',
    note: 'Entierra mil bellotas y olvida novecientas. Gracias a su mala cabeza sigue habiendo robles donde colgarse.',
  },
];

export function recordBestiary(g, id, killed = false) {
  if (!g || !g.save || !g.save.flags || !id) return;
  const k = 'bst_' + id;
  g.save.flags[k] = killed ? 2 : Math.max(g.save.flags[k] || 0, 1);
}
