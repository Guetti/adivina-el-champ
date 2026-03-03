"use client";

import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';

type CampeonData = {
  posiciones: string[];
  region: string;
  genero: string;
  especie: string;
};

type CampeonesMap = Record<string, CampeonData>;

type Campeon = {
  nombre: string;
} & CampeonData;

type CampeonesResponse = {
  campeones?: CampeonesMap;
};

function normalize(value: unknown): string {
  return String(value ?? '').trim().toLowerCase();
}

function iconoSrc(nombre: string): string {
  return `/iconos_campeones/${encodeURIComponent(nombre)}.png`;
}

function capitalizeFirst(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function App() {
  const [campeonesMap, setCampeonesMap] = useState<CampeonesMap>({});
  const [descartados, setDescartados] = useState<string[]>([]);
  const [campeonJugador, setCampeonJugador] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargar() {
      try {
        setCargando(true);
        const res = await fetch('/campeones.json');
        if (!res.ok) {
          throw new Error('No se pudo cargar campeones.json');
        }
        const data: CampeonesResponse = await res.json();
        setCampeonesMap(data.campeones || {});
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Error cargando datos');
      } finally {
        setCargando(false);
      }
    }
    cargar();
  }, []);

  const campeones = useMemo<Campeon[]>(
    () =>
      Object.entries(campeonesMap)
        .map(([nombre, datos]) => ({ nombre, ...datos }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [campeonesMap]
  );

  const descartadosSet = useMemo(() => new Set(descartados), [descartados]);

  const activos = useMemo(
    () => campeones.filter((c) => !descartadosSet.has(c.nombre)),
    [campeones, descartadosSet]
  );

  const listaDescartados = useMemo(
    () => campeones.filter((c) => descartadosSet.has(c.nombre)),
    [campeones, descartadosSet]
  );

  const datosCampeonJugador = useMemo(
    () => campeones.find((c) => c.nombre === campeonJugador) || null,
    [campeones, campeonJugador]
  );

  const opciones = useMemo<{
    posiciones: string[];
    regiones: string[];
    generos: string[];
    especies: string[];
  }>(() => {
    const posiciones = new Set<string>();
    const regiones = new Set<string>();
    const generos = new Set<string>();
    const especies = new Set<string>();

    campeones.forEach((campeon) => {
      (campeon.posiciones || []).forEach((p) => posiciones.add(p));
      regiones.add(campeon.region);
      generos.add(campeon.genero);
      especies.add(campeon.especie);
    });

    const ordenar = (a: string, b: string) => a.localeCompare(b, 'es');

    return {
      posiciones: [...posiciones].sort(ordenar),
      regiones: [...regiones].sort(ordenar),
      generos: [...generos].sort(ordenar),
      especies: [...especies].sort(ordenar),
    };
  }, [campeones]);

  const puedeDescartar = Boolean(campeonJugador);

  function agregarDescartados(nombres: string[]) {
    if (!puedeDescartar) return;
    if (nombres.length === 0) return;
    setDescartados((prev) => [...new Set([...prev, ...nombres])]);
  }

  function descartarPorRegion(region: string) {
    const nuevos = activos
      .filter((c) => normalize(c.region) === normalize(region))
      .map((c) => c.nombre);
    agregarDescartados(nuevos);
  }

  function descartarPorGenero(genero: string) {
    const nuevos = activos
      .filter((c) => normalize(c.genero) === normalize(genero))
      .map((c) => c.nombre);
    agregarDescartados(nuevos);
  }

  function descartarPorPosicion(posicion: string) {
    const nuevos = activos
      .filter((c) => (c.posiciones || []).some((p) => normalize(p) === normalize(posicion)))
      .map((c) => c.nombre);
    agregarDescartados(nuevos);
  }

  function descartarPorEspecie(especie: string) {
    const nuevos = activos
      .filter((c) => normalize(c.especie) === normalize(especie))
      .map((c) => c.nombre);
    agregarDescartados(nuevos);
  }

  function descartarPorClick(nombre: string) {
    if (!puedeDescartar) return;
    const nuevos = [nombre];
    if (nuevos.length === 0) return;
    agregarDescartados(nuevos);
  }

  function restaurarPorClick(nombre: string) {
    if (!puedeDescartar) return;
    setDescartados((prev) => prev.filter((n) => n !== nombre));
  }

  function seleccionarCampeonJugador(nombre: string) {
    setCampeonJugador(nombre);
  }

  function reiniciarTablero() {
    setDescartados([]);
  }

  const panelClass =
    'rounded-xl border border-slate-700/80 bg-slate-900/80 p-4 backdrop-blur-sm';
  const baseCardClass = 'rounded-lg border border-slate-700 bg-slate-900 p-2.5';
  const metaClass = 'mt-0.5 text-xs text-slate-400';
  const quickButtonClass =
    'w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-left text-sm text-slate-100 transition hover:border-sky-400 disabled:cursor-not-allowed disabled:opacity-60';

  if (cargando) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-350 bg-[radial-gradient(circle_at_top,#1e293b_0%,#0b1020_65%)] px-6 py-6 text-slate-200">
        <h1 className="mb-2 text-3xl font-semibold">Adivina el Champ</h1>
        <p className="text-slate-400">Cargando campeones...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-350 bg-[radial-gradient(circle_at_top,#1e293b_0%,#0b1020_65%)] px-6 py-6 text-slate-200">
        <h1 className="mb-2 text-3xl font-semibold">Adivina el Champ</h1>
        <p className="text-slate-400">Error: {error}</p>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-400 px-6 py-6 text-slate-200">
      <h1 className="mb-2 text-3xl font-semibold">Adivina el Champ</h1>
      <p className="mb-5 text-slate-400">
        Elige tu campeón primero. Clic en activo = descartar · clic en descartado = restaurar.
      </p>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[260px_minmax(0,1fr)_300px]">
        <aside className={`${panelClass} top-3 xl:sticky`}>
          <h2 className="mb-3 text-lg font-medium">Tu campeón</h2>
          <select
            className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-400"
            value={campeonJugador}
            onChange={(e) => seleccionarCampeonJugador(e.target.value)}
          >
            <option value="">Selecciona un campeón...</option>
            {campeones.map((campeon) => (
              <option key={campeon.nombre} value={campeon.nombre}>
                {campeon.nombre}
              </option>
            ))}
          </select>

          {!campeonJugador ? (
            <p className="mt-2.5 text-xs text-slate-400">
              Debes elegir un campeón para comenzar a descartar.
            </p>
          ) : (
            <article className={`${baseCardClass} mt-3`}>
              <Image
                src={iconoSrc(campeonJugador)}
                alt={campeonJugador}
                width={256}
                height={256}
                className="mb-2 aspect-square w-full rounded-md border border-slate-600 object-cover"
              />
              <h3 className="mb-1 text-sm font-medium">{campeonJugador}</h3>
              <p className={metaClass}>Este campeón es tu selección actual (también puedes descartarlo).</p>
              {datosCampeonJugador && (
                <>
                  <p className={metaClass}>
                    Posiciones: {(datosCampeonJugador.posiciones || []).join(', ')}
                  </p>
                  <p className={metaClass}>Región: {capitalizeFirst(datosCampeonJugador.region)}</p>
                  <p className={metaClass}>Género: {capitalizeFirst(datosCampeonJugador.genero)}</p>
                  <p className={metaClass}>Especie: {capitalizeFirst(datosCampeonJugador.especie)}</p>
                </>
              )}
            </article>
          )}
        </aside>

        <div className="min-w-0">
          <section className={panelClass}>
            <div className="text-slate-300">
              Activos: {activos.length} · Descartados: {listaDescartados.length}
              {!puedeDescartar ? ' · Selecciona tu campeón para habilitar descarte' : ''}
            </div>
          </section>

          <section className={`${panelClass} mt-4`}>
            <h2 className="mb-3 text-lg font-medium">Personajes activos</h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2.5">
              {activos.map((campeon) => (
                <article
                  key={campeon.nombre}
                  className={`${baseCardClass} ${puedeDescartar ? 'cursor-pointer transition hover:-translate-y-0.5 hover:border-sky-400' : ''}`}
                  onClick={() => descartarPorClick(campeon.nombre)}
                >
                  <Image
                    src={iconoSrc(campeon.nombre)}
                    alt={campeon.nombre}
                    width={256}
                    height={256}
                    className="mb-2 aspect-square w-full rounded-md border border-slate-600 object-cover"
                  />
                  <h3 className="mb-1 text-sm font-medium">{campeon.nombre}</h3>
                  <p className={metaClass}>Posiciones: {(campeon.posiciones || []).join(', ')}</p>
                  <p className={metaClass}>Región: {capitalizeFirst(campeon.region)}</p>
                  <p className={metaClass}>Género: {capitalizeFirst(campeon.genero)}</p>
                  <p className={metaClass}>Especie: {capitalizeFirst(campeon.especie)}</p>
                </article>
              ))}
            </div>
          </section>

          <section className={`${panelClass} mt-4`}>
            <h2 className="mb-3 text-lg font-medium">Descartados</h2>
            {listaDescartados.length === 0 ? (
              <p className="mb-0 text-slate-400">
                Aún no hay personajes descartados.
              </p>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-2.5 opacity-90">
                {listaDescartados.map((campeon) => (
                  <article
                    key={campeon.nombre}
                    className={`${baseCardClass} border-slate-800 bg-slate-950 ${puedeDescartar ? 'cursor-pointer transition hover:-translate-y-0.5 hover:border-sky-400' : ''}`}
                    onClick={() => restaurarPorClick(campeon.nombre)}
                  >
                    <Image
                      src={iconoSrc(campeon.nombre)}
                      alt={campeon.nombre}
                      width={256}
                      height={256}
                      className="mb-2 aspect-square w-full rounded-md border border-slate-600 object-cover"
                    />
                    <h3 className="mb-1 text-sm font-medium">{campeon.nombre}</h3>
                    <p className={metaClass}>Posiciones: {(campeon.posiciones || []).join(', ')}</p>
                    <p className={metaClass}>Región: {capitalizeFirst(campeon.region)}</p>
                    <p className={metaClass}>Género: {capitalizeFirst(campeon.genero)}</p>
                    <p className={metaClass}>Especie: {capitalizeFirst(campeon.especie)}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className={`${panelClass} max-h-none overflow-visible xl:sticky xl:top-3 xl:max-h-[calc(100vh-24px)] xl:overflow-auto`}>
          <h2 className="mb-3 text-lg font-medium">Descarte rápido</h2>
          <button
            className={`${quickButtonClass} mb-1.5`}
            onClick={reiniciarTablero}
            disabled={!puedeDescartar}
          >
            Reiniciar tablero
          </button>

          <h3 className="mb-2 mt-3.5 text-sm font-medium text-slate-300">Género</h3>
          <div className="grid gap-2">
            {opciones.generos.map((genero) => (
              <button
                key={genero}
                className={quickButtonClass}
                onClick={() => descartarPorGenero(genero)}
                disabled={!puedeDescartar}
              >
                Descartar {capitalizeFirst(genero)}
              </button>
            ))}
          </div>

          <h3 className="mb-2 mt-3.5 text-sm font-medium text-slate-300">Posiciones</h3>
          <div className="grid gap-2">
            {opciones.posiciones.map((posicion) => (
              <button
                key={posicion}
                className={quickButtonClass}
                onClick={() => descartarPorPosicion(posicion)}
                disabled={!puedeDescartar}
              >
                Descartar {posicion}
              </button>
            ))}
          </div>

          <h3 className="mb-2 mt-3.5 text-sm font-medium text-slate-300">Regiones</h3>
          <div className="grid gap-2">
            {opciones.regiones.map((region) => (
              <button
                key={region}
                className={quickButtonClass}
                onClick={() => descartarPorRegion(region)}
                disabled={!puedeDescartar}
              >
                Descartar {capitalizeFirst(region)}
              </button>
            ))}
          </div>

          <h3 className="mb-2 mt-3.5 text-sm font-medium text-slate-300">Especies</h3>
          <div className="grid gap-2">
            {opciones.especies.map((especie) => (
              <button
                key={especie}
                className={quickButtonClass}
                onClick={() => descartarPorEspecie(especie)}
                disabled={!puedeDescartar}
              >
                Descartar {capitalizeFirst(especie)}
              </button>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}
