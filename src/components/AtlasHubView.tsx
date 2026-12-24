import { useMemo, useState } from 'react';
import { ArrowRight, GitBranch, HeartPulse, Layers, Network, Split } from 'lucide-react';
import { ORGAN_ATLAS, HEALTHY_VS_DISEASED_ATLAS } from '@/src/data/atlas/organsAndComparisons';
import { RECEPTOR_LIBRARY } from '@/src/data/atlas/receptors';
import { PATHWAY_LIBRARY } from '@/src/data/atlas/pathways';
import { DRUGS_300, DRUG_BY_ID } from '@/src/data/drugs';
import type { AppView } from '@/src/types/pharmacology';

interface AtlasHubViewProps {
  activeView: AppView;
  initialReceptorId?: string;
  initialPathwayId?: string;
  onNavigate: (view: AppView) => void;
  onOpenDrug: (drugId: string) => void;
}

const BODY_HOTSPOTS: { id: string; label: string; cx: number; cy: number }[] = [
  { id: 'brain', label: 'Brain', cx: 110, cy: 36 },
  { id: 'eyes', label: 'Eyes', cx: 138, cy: 48 },
  { id: 'thyroid', label: 'Thyroid', cx: 110, cy: 78 },
  { id: 'lungs', label: 'Lungs', cx: 76, cy: 122 },
  { id: 'heart', label: 'Heart', cx: 124, cy: 132 },
  { id: 'liver', label: 'Liver', cx: 82, cy: 170 },
  { id: 'pancreas', label: 'Pancreas', cx: 126, cy: 184 },
  { id: 'adrenal', label: 'Adrenals', cx: 88, cy: 198 },
  { id: 'kidneys', label: 'Kidneys', cx: 134, cy: 208 },
  { id: 'gi', label: 'GI Tract', cx: 108, cy: 230 },
  { id: 'reproductive', label: 'Reproductive', cx: 110, cy: 274 },
  { id: 'vessels', label: 'Vessels', cx: 52, cy: 205 },
  { id: 'bone-marrow', label: 'Marrow', cx: 156, cy: 295 },
  { id: 'skin', label: 'Skin', cx: 46, cy: 145 },
  { id: 'immune', label: 'Immune', cx: 164, cy: 155 },
];

export function AtlasHubView({
  activeView,
  initialReceptorId,
  initialPathwayId,
  onNavigate,
  onOpenDrug,
}: AtlasHubViewProps) {
  const [selectedOrganId, setSelectedOrganId] = useState(ORGAN_ATLAS[0].id);
  const [selectedComparisonId, setSelectedComparisonId] = useState(HEALTHY_VS_DISEASED_ATLAS[0].id);
  const [showComparisonsTab, setShowComparisonsTab] = useState(false);

  const [selectedReceptorId, setSelectedReceptorId] = useState(initialReceptorId || RECEPTOR_LIBRARY[0].id);
  const [selectedPathwayId, setSelectedPathwayId] = useState(initialPathwayId || PATHWAY_LIBRARY[0].id);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Bidirectional Knowledge Graph State
  const [graphDrugId, setGraphDrugId] = useState('001');
  const [graphSearch, setGraphSearch] = useState('');

  const selectedOrgan = ORGAN_ATLAS.find((o) => o.id === selectedOrganId) ?? ORGAN_ATLAS[0];
  const selectedComparison =
    HEALTHY_VS_DISEASED_ATLAS.find((c) => c.id === selectedComparisonId) ?? HEALTHY_VS_DISEASED_ATLAS[0];
  const selectedReceptor = RECEPTOR_LIBRARY.find((r) => r.id === selectedReceptorId) ?? RECEPTOR_LIBRARY[0];
  const selectedPathway = PATHWAY_LIBRARY.find((p) => p.id === selectedPathwayId) ?? PATHWAY_LIBRARY[0];
  const activePathwayNode =
    selectedPathway.nodes.find((n) => n.id === selectedNodeId) ?? selectedPathway.nodes[0];

  const graphDrug = DRUG_BY_ID[graphDrugId] ?? DRUG_BY_ID['001'];
  const graphClassSiblings = useMemo(
    () =>
      DRUGS_300.filter(
        (d) => d.pharmacologicalClass === graphDrug.pharmacologicalClass && d.id !== graphDrug.id,
      ).slice(0, 6),
    [graphDrug],
  );
  const graphReceptors = useMemo(
    () => RECEPTOR_LIBRARY.filter((r) => graphDrug.receptorIds.includes(r.id)),
    [graphDrug],
  );
  const graphPathways = useMemo(
    () => PATHWAY_LIBRARY.filter((p) => graphDrug.pathwayIds.includes(p.id)),
    [graphDrug],
  );
  const graphSearchMatches = useMemo(() => {
    const q = graphSearch.trim().toLowerCase();
    if (!q) return DRUGS_300.slice(0, 12);
    return DRUGS_300.filter(
      (d) =>
        d.genericName.toLowerCase().includes(q) ||
        d.pharmacologicalClass.toLowerCase().includes(q) ||
        d.indicationsShort.some((i) => i.toLowerCase().includes(q)),
    ).slice(0, 12);
  }, [graphSearch]);

  const tabMode: 'organs' | 'comparisons' | 'receptors' | 'pathways' | 'graph' =
    activeView === 'receptors'
      ? 'receptors'
      : activeView === 'pathways'
      ? 'pathways'
      : activeView === 'knowledge-graph'
      ? 'graph'
      : showComparisonsTab
      ? 'comparisons'
      : 'organs';

  return (
    <div className="space-y-6">
      {/* Sub-Navigation Bar */}
      <div className="space-y-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-700">
            Interactive Visual Pharmacology Atlas
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-slate-900">
            Organs, Receptors, Pathways &amp; Knowledge Graph
          </h1>
        </div>

        <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1" role="tablist">
          <button
            type="button"
            onClick={() => {
              setShowComparisonsTab(false);
              onNavigate('atlas');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              tabMode === 'organs' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <HeartPulse className="h-3.5 w-3.5" /> Organs (15)
          </button>
          <button
            type="button"
            onClick={() => {
              setShowComparisonsTab(true);
              onNavigate('atlas');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              tabMode === 'comparisons' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Split className="h-3.5 w-3.5" /> Healthy vs Diseased
          </button>
          <button
            type="button"
            onClick={() => onNavigate('receptors')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              tabMode === 'receptors' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Layers className="h-3.5 w-3.5" /> Receptors ({RECEPTOR_LIBRARY.length})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('pathways')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              tabMode === 'pathways' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" /> Pathways ({PATHWAY_LIBRARY.length})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('knowledge-graph')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              tabMode === 'graph' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Network className="h-3.5 w-3.5" /> Knowledge Graph
          </button>
        </div>
      </div>

      {/* TAB 1: ANATOMICAL ORGANS ATLAS */}
      {tabMode === 'organs' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
            <p className="font-mono text-xs font-semibold uppercase text-slate-500">
              Select Any Anatomical Organ
            </p>
            <div className="mt-3 flex justify-center">
              <svg viewBox="0 0 220 355" className="w-full max-w-[260px] h-auto" role="img" aria-label="Interactive human anatomical organ selector">
                {/* Clean clinical human silhouette */}
                <circle cx="110" cy="36" r="24" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.5" />
                <path
                  d="M96 60 L124 60 L128 76 L160 88 C172 94 176 112 174 176 L160 180 L154 128 L150 250 L144 345 L118 345 L112 272 L108 272 L102 345 L76 345 L70 250 L66 128 L60 180 L46 176 C44 112 48 94 60 88 L92 76 Z"
                  fill="#F8FAFC"
                  stroke="#94A3B8"
                  strokeWidth="1.5"
                />
                {BODY_HOTSPOTS.map((spot) => {
                  const active = spot.id === selectedOrgan.id;
                  return (
                    <g
                      key={spot.id}
                      onClick={() => setSelectedOrganId(spot.id)}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect ${spot.label}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setSelectedOrganId(spot.id);
                      }}
                    >
                      <circle
                        cx={spot.cx}
                        cy={spot.cy}
                        r={active ? 10 : 7}
                        fill={active ? '#0284C7' : '#FFFFFF'}
                        stroke={active ? '#0F172A' : '#0284C7'}
                        strokeWidth={active ? 2.5 : 1.5}
                      />
                      <text
                        x={spot.cx}
                        y={spot.cy - 11}
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight={active ? '700' : '500'}
                        fill={active ? '#0F172A' : '#475569'}
                      >
                        {spot.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
              {ORGAN_ATLAS.map((org) => (
                <button
                  key={org.id}
                  type="button"
                  onClick={() => setSelectedOrganId(org.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                    org.id === selectedOrgan.id
                      ? 'bg-sky-700 text-white'
                      : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {org.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 space-y-5">
            <div>
              <p className="font-mono text-xs font-semibold uppercase text-sky-700">{selectedOrgan.system}</p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-slate-900">{selectedOrgan.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{selectedOrgan.summary}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <h3 className="text-xs font-mono font-semibold uppercase text-sky-800">Key Receptors &amp; Targets</h3>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-xs text-slate-700">
                  {selectedOrgan.keyReceptors.map((kr) => (
                    <li key={kr}>{kr}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <h3 className="text-xs font-mono font-semibold uppercase text-emerald-800">Physiological Processes</h3>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-xs text-slate-700">
                  {selectedOrgan.physiologicalProcesses.map((pp) => (
                    <li key={pp}>{pp}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 text-xs text-amber-950">
              <strong>Clinical Pharmacy Pearl:</strong> {selectedOrgan.clinicalPearl}
            </div>

            <div>
              <h3 className="text-xs font-mono font-semibold uppercase text-slate-500">
                Linked Medicines Acting on {selectedOrgan.name.split(' ')[0]}
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {selectedOrgan.linkedDrugIds.map((id) => {
                  const d = DRUG_BY_ID[id];
                  if (!d) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onOpenDrug(id)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-sky-400 hover:text-sky-800"
                    >
                      #{d.id} {d.genericName}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HEALTHY VS DISEASED COMPARISONS */}
      {tabMode === 'comparisons' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {HEALTHY_VS_DISEASED_ATLAS.map((comp) => (
              <button
                key={comp.id}
                type="button"
                onClick={() => setSelectedComparisonId(comp.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
                  comp.id === selectedComparison.id
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {comp.title.split('(')[0].trim()}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <p className="font-mono text-xs uppercase text-sky-700">{selectedComparison.organ}</p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-slate-900">{selectedComparison.title}</h2>
              <p className="mt-1.5 text-sm text-slate-600">{selectedComparison.summary}</p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-mono uppercase">
                  <tr>
                    <th className="px-4 py-3 text-slate-500">Clinical Parameter</th>
                    <th className="px-4 py-3 text-emerald-800">{selectedComparison.healthyTitle}</th>
                    <th className="px-4 py-3 text-red-800">{selectedComparison.diseasedTitle}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {selectedComparison.rows.map((row) => (
                    <tr key={row.parameter}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{row.parameter}</td>
                      <td className="px-4 py-3 text-slate-700 bg-emerald-50/20">{row.healthy}</td>
                      <td className="px-4 py-3 text-slate-700 bg-red-50/20">{row.diseased}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <h3 className="text-xs font-mono font-semibold uppercase text-slate-500">
                How Targeted Pharmacology Restores Homeostasis
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {selectedComparison.pharmacologicalInterventions.map((inv) => (
                  <button
                    key={inv.drugId}
                    type="button"
                    onClick={() => onOpenDrug(inv.drugId)}
                    className="rounded-xl border border-slate-200 p-4 text-left hover:border-sky-400 hover:bg-sky-50/30"
                  >
                    <p className="text-sm font-semibold text-sky-900">
                      #{inv.drugId} {inv.drugName}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{inv.mechanismCorrection}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RECEPTOR LIBRARY */}
      {tabMode === 'receptors' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-4 max-h-[680px] overflow-y-auto space-y-1.5">
            {RECEPTOR_LIBRARY.map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => setSelectedReceptorId(rec.id)}
                className={`w-full rounded-xl border p-3 text-left transition-colors ${
                  rec.id === selectedReceptor.id
                    ? 'border-sky-500 bg-sky-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <p className="text-sm font-semibold text-slate-900">{rec.name}</p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                  {rec.gProtein} · {rec.family}
                </p>
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-mono text-xs font-semibold uppercase text-sky-700">
                  {selectedReceptor.family} · Coupling: {selectedReceptor.gProtein}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-slate-900">{selectedReceptor.name}</h2>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="font-mono font-semibold uppercase text-slate-500">Anatomical Locations</h3>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-slate-700">
                  {selectedReceptor.location.map((loc) => (
                    <li key={loc}>{loc}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-4">
                <h3 className="font-mono font-semibold uppercase text-violet-800">Intracellular Signalling</h3>
                <p className="mt-2 text-slate-800 leading-relaxed">{selectedReceptor.intracellularSignaling}</p>
                <p className="mt-2 text-slate-600">
                  <strong>Normal Function:</strong> {selectedReceptor.normalFunction}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/30 p-4">
                <h3 className="font-mono font-semibold uppercase text-emerald-800">Effects of Activation (Agonists)</h3>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-slate-700">
                  {selectedReceptor.effectsOfActivation.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
                {selectedReceptor.agonistDrugIds.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-emerald-200/70 pt-2.5">
                    {selectedReceptor.agonistDrugIds.map((id) => {
                      const d = DRUG_BY_ID[id];
                      return d ? (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onOpenDrug(id)}
                          className="rounded bg-white border border-emerald-300 px-2 py-1 font-semibold text-emerald-900 hover:bg-emerald-100"
                        >
                          #{d.id} {d.genericName}
                        </button>
                      ) : null;
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-red-200 bg-red-50/30 p-4">
                <h3 className="font-mono font-semibold uppercase text-red-800">Effects of Inhibition (Antagonists)</h3>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-slate-700">
                  {selectedReceptor.effectsOfInhibition.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
                {selectedReceptor.antagonistDrugIds.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-red-200/70 pt-2.5">
                    {selectedReceptor.antagonistDrugIds.map((id) => {
                      const d = DRUG_BY_ID[id];
                      return d ? (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onOpenDrug(id)}
                          className="rounded bg-white border border-red-300 px-2 py-1 font-semibold text-red-900 hover:bg-red-100"
                        >
                          #{d.id} {d.genericName}
                        </button>
                      ) : null;
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="text-xs text-slate-600">
              <strong className="text-slate-900">Clinical Conditions:</strong> {selectedReceptor.clinicalConditions.join(' · ')}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: INTERACTIVE PATHWAY LIBRARY */}
      {tabMode === 'pathways' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {PATHWAY_LIBRARY.map((pw) => (
              <button
                key={pw.id}
                type="button"
                onClick={() => {
                  setSelectedPathwayId(pw.id);
                  setSelectedNodeId(pw.nodes[0]?.id ?? null);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  pw.id === selectedPathway.id
                    ? 'bg-violet-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {pw.name}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <p className="font-mono text-xs font-semibold uppercase text-violet-700">{selectedPathway.category}</p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-slate-900">{selectedPathway.name}</h2>
              <p className="mt-1 text-sm text-slate-600">{selectedPathway.summary}</p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-4">
              <svg viewBox="0 0 800 320" className="w-full min-w-[660px] h-auto" role="img" aria-label={`Interactive diagram for ${selectedPathway.name}`}>
                <defs>
                  <marker id="arrow-pw" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                    <path d="M0,0 L8,4 L0,8 Z" fill="#64748B" />
                  </marker>
                </defs>
                {selectedPathway.edges.map((edge, idx) => {
                  const fromNode = selectedPathway.nodes.find((n) => n.id === edge.from);
                  const toNode = selectedPathway.nodes.find((n) => n.id === edge.to);
                  if (!fromNode || !toNode) return null;
                  const x1 = fromNode.x + 158;
                  const y1 = fromNode.y + 36;
                  const x2 = toNode.x;
                  const y2 = toNode.y + 36;
                  return (
                    <g key={`${edge.from}-${edge.to}-${idx}`}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#94A3B8"
                        strokeWidth="2"
                        markerEnd="url(#arrow-pw)"
                      />
                      {edge.label && (
                        <text
                          x={(x1 + x2) / 2}
                          y={(y1 + y2) / 2 - 8}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontFamily="IBM Plex Mono"
                          fill="#475569"
                        >
                          {edge.label}
                        </text>
                      )}
                    </g>
                  );
                })}

                {selectedPathway.nodes.map((node) => {
                  const isActive = activePathwayNode?.id === node.id;
                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedNodeId(node.id)}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect node ${node.label}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setSelectedNodeId(node.id);
                      }}
                    >
                      <rect
                        x={node.x}
                        y={node.y}
                        width="158"
                        height="72"
                        rx="10"
                        fill={isActive ? node.color : '#FFFFFF'}
                        stroke={node.color}
                        strokeWidth={isActive ? '3' : '1.75'}
                      />
                      <foreignObject x={node.x + 6} y={node.y + 6} width="146" height="60">
                        <div className="flex h-full flex-col items-center justify-center text-center leading-tight">
                          <span
                            className={`text-[10.5px] font-bold ${
                              isActive ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            {node.label}
                          </span>
                          <span
                            className={`mt-1 text-[9px] ${
                              isActive ? 'text-slate-100' : 'text-slate-500'
                            }`}
                          >
                            {node.sublabel}
                          </span>
                        </div>
                      </foreignObject>
                    </g>
                  );
                })}
              </svg>
            </div>

            {activePathwayNode && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900">
                    Node Focus: {activePathwayNode.label} ({activePathwayNode.sublabel})
                  </h3>
                  <span className="font-mono text-xs text-violet-700">Click any node above to inspect acting drugs</span>
                </div>
                <p className="text-xs text-slate-700">
                  <strong>Physiological Role:</strong> {activePathwayNode.role}
                </p>
                <p className="text-xs text-slate-800">
                  <strong>Pharmacological Modulation:</strong> {activePathwayNode.drugActionSummary}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {activePathwayNode.drugIds.map((id) => {
                    const d = DRUG_BY_ID[id];
                    return d ? (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onOpenDrug(id)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-violet-400 hover:text-violet-800"
                      >
                        #{d.id} {d.genericName} →
                      </button>
                    ) : null;
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: INTERCONNECTED KNOWLEDGE GRAPH */}
      {tabMode === 'graph' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-4 space-y-3">
            <label htmlFor="graph-search" className="block font-mono text-xs font-semibold uppercase text-slate-500">
              Select Focus Medicine (Bidirectional Graph)
            </label>
            <input
              id="graph-search"
              type="search"
              value={graphSearch}
              onChange={(e) => setGraphSearch(e.target.value)}
              placeholder="Search any of 300 drugs or diseases..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
            <div className="max-h-[460px] overflow-y-auto space-y-1">
              {graphSearchMatches.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setGraphDrugId(d.id)}
                  className={`w-full rounded-lg border px-3 py-2 text-left text-xs ${
                    d.id === graphDrug.id
                      ? 'border-sky-500 bg-sky-50 font-semibold text-sky-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  #{d.id} {d.genericName}
                  <span className="block text-[11px] font-normal text-slate-500">{d.pharmacologicalClass}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs uppercase text-sky-700">Bidirectional Pharmacology Knowledge Web</p>
                <h2 className="font-serif text-2xl font-semibold text-slate-900">
                  #{graphDrug.id} {graphDrug.genericName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onOpenDrug(graphDrug.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Open Full Lesson <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* 5-Column Linked Knowledge Progression */}
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase text-sky-800">1. Pharmacological Class &amp; Siblings</p>
                <p className="text-sm font-semibold text-slate-900">{graphDrug.pharmacologicalClass}</p>
                <p className="text-xs text-slate-600">{graphDrug.therapeuticClass}</p>
                {graphClassSiblings.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {graphClassSiblings.map((sib) => (
                      <button
                        key={sib.id}
                        type="button"
                        onClick={() => setGraphDrugId(sib.id)}
                        className="rounded border border-sky-200 bg-white px-2 py-1 text-[11px] font-medium text-sky-900 hover:bg-sky-100"
                      >
                        #{sib.id} {sib.genericName}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-4 space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase text-violet-800">2. Molecular Targets &amp; Receptors</p>
                <p className="text-xs text-slate-700">{graphDrug.primaryTargetsShort.join(' · ')}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {graphReceptors.map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => {
                        setSelectedReceptorId(rec.id);
                        onNavigate('receptors');
                      }}
                      className="rounded border border-violet-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-violet-900 hover:bg-violet-100"
                    >
                      {rec.name} ({rec.gProtein}) →
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase text-emerald-800">3. Signalling Pathways &amp; Organs</p>
                <p className="text-xs text-slate-700">Organs: {graphDrug.organSystems.join(' · ')}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {graphPathways.map((pw) => (
                    <button
                      key={pw.id}
                      type="button"
                      onClick={() => {
                        setSelectedPathwayId(pw.id);
                        onNavigate('pathways');
                      }}
                      className="rounded border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100"
                    >
                      {pw.name} →
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase text-amber-800">4. Disease States &amp; Clinical Applications</p>
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-800">
                  {graphDrug.indicationsShort.map((ind) => (
                    <li key={ind}>{ind}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
