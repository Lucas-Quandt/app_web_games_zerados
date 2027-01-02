// Endpoint serverless para geocodificar um endereço digitado pelo dono do quarto
// e calcular automaticamente o ponto na rua + ângulo (heading) olhando DE DENTRO DA CASA PRA RUA
// (assim, ao abrir a janela 3D, você vê a sua rua e o lado oposto, sem ver a frente da própria casa!).

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/** Calcula o azimute (0° = Norte, 90° = Leste, 180° = Sul, 270° = Oeste) de A -> B. */
function computeBearing(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dLambda = toRad(lng2 - lng1);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  const brng = (toDeg(Math.atan2(y, x)) + 360) % 360;
  return Math.round(brng);
}

/** Distância aproximada em metros entre duas coordenadas (Haversine). */
function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  if (q.length < 3) {
    return Response.json(
      { ok: false, error: "Digite um endereço mais completo (ex.: Rua, número, cidade)." },
      { status: 400 },
    );
  }

  let houseLat: number | null = null;
  let houseLng: number | null = null;
  let displayName = q;

  // 1) Tenta OpenStreetMap Nominatim (excelente para endereços brasileiros com número!)
  try {
    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&q=${encodeURIComponent(q)}`,
      {
        headers: {
          "User-Agent": "MeusJogosZerados/1.0 (https://meus-jogos-zerados.vercel.app)",
          "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
        },
      },
    );
    if (nomRes.ok) {
      const nomData = (await nomRes.json()) as Array<{
        lat?: string;
        lon?: string;
        display_name?: string;
      }>;
      if (Array.isArray(nomData) && nomData[0]?.lat && nomData[0]?.lon) {
        houseLat = Number(nomData[0].lat);
        houseLng = Number(nomData[0].lon);
        displayName = nomData[0].display_name || q;
      }
    }
  } catch {
    // tenta fallback Photon abaixo
  }

  // 2) Fallback: Photon (Komoot/OSM) caso o Nominatim não encontre ou limite a requisição
  if (houseLat === null || houseLng === null || !Number.isFinite(houseLat) || !Number.isFinite(houseLng)) {
    try {
      const phRes = await fetch(
        `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=1&lang=pt`,
        { headers: { "User-Agent": "MeusJogosZerados/1.0" } },
      );
      if (phRes.ok) {
        const phData = (await phRes.json()) as {
          features?: Array<{
            geometry?: { coordinates?: [number, number] };
            properties?: { name?: string; street?: string; housenumber?: string; city?: string; state?: string; country?: string };
          }>;
        };
        const f = phData.features?.[0];
        if (f?.geometry?.coordinates) {
          houseLng = Number(f.geometry.coordinates[0]);
          houseLat = Number(f.geometry.coordinates[1]);
          const p = f.properties ?? {};
          const parts = [p.street || p.name, p.housenumber, p.city, p.state, p.country].filter(Boolean);
          if (parts.length > 0) displayName = parts.join(", ");
        }
      }
    } catch {
      // ignora
    }
  }

  if (houseLat === null || houseLng === null || !Number.isFinite(houseLat) || !Number.isFinite(houseLng)) {
    return Response.json(
      { ok: false, error: "Não encontrei esse endereço. Tente incluir o nome da rua, número e cidade." },
      { status: 404 },
    );
  }

  // 3) Encontra o ponto exato na RUA bem em frente à casa (OSRM Nearest) para calcular o ângulo OLHANDO PRA FORA DA CASA!
  let roadLat = houseLat;
  let roadLng = houseLng;
  let heading = 0;
  let roadName = "";

  try {
    const osrmRes = await fetch(
      `https://router.project-osrm.org/nearest/v1/driving/${houseLng},${houseLat}?number=1`,
      { headers: { "User-Agent": "MeusJogosZerados/1.0" } },
    );
    if (osrmRes.ok) {
      const osrmData = (await osrmRes.json()) as {
        waypoints?: Array<{ location?: [number, number]; name?: string }>;
      };
      const wp = osrmData.waypoints?.[0];
      if (wp?.location && wp.location.length === 2) {
        const rLng = Number(wp.location[0]);
        const rLat = Number(wp.location[1]);
        if (Number.isFinite(rLat) && Number.isFinite(rLng)) {
          roadLat = rLat;
          roadLng = rLng;
          roadName = wp.name || "";
          const dist = haversineMeters(houseLat, houseLng, roadLat, roadLng);
          if (dist >= 1.5) {
            // Vetor CASA -> RUA: coloca a casa atrás da câmera e olha direto pra rua e pro lado oposto!
            heading = computeBearing(houseLat, houseLng, roadLat, roadLng);
          }
        }
      }
    }
  } catch {
    // usa coordenadas da casa com heading padrão
  }

  return Response.json(
    {
      ok: true,
      address: q,
      displayName,
      roadName,
      lat: Number(roadLat.toFixed(6)),
      lng: Number(roadLng.toFixed(6)),
      houseLat: Number(houseLat.toFixed(6)),
      houseLng: Number(houseLng.toFixed(6)),
      heading,
      pitch: 0,
    },
    {
      headers: {
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
}
