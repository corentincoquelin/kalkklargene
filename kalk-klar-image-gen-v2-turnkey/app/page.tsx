'use client';
import React, { useMemo, useState, useEffect } from 'react';
import { PDFDocument, StandardFonts } from 'pdf-lib';

// mm -> pt helper
const mmToPt = (mm: number) => (mm / 25.4) * 72;

export default function Page() {
  const [file, setFile] = useState<File | null>(null);
  const [mask, setMask] = useState<File | null>(null);
  const [mode, setMode] = useState<'edit' | 'generate'>('edit');
  const [size, setSize] = useState('1024x1024');
  const [customPrompt, setCustomPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Presets
  const presetKLAR = useMemo(() => (
    'Convertir la photo en affiche KLAR strictement N&B (noir 100%, blanc pur), traits fins, nuances de gris très légères uniquement si nécessaires, fond blanc, composition fidèle à la photo sans ajout d’éléments, contours nets, rendu sobre et réaliste minimaliste. Sortie prête pour impression A3 avec marge blanche de 20 mm, aucun grain ni texture.'
  ), []);

  const presetKALK = useMemo(() => (
    'Affiche style travel poster vintage 50s fidèle à la composition originale, illustration vectorielle propre (sans grain, sans texture), traits fins, aplats nets, couleur dominante forte (hors palette photo) mais harmonisée avec la typographie, format A3 avec marge blanche 20 mm. Texte en bas sur 3 lignes: lieu (grand), pays/région (moyen), date (petit).'
  ), []);

  // Par défaut: KALK si l'utilisateur ne tape rien
  useEffect(() => {
    setCustomPrompt(presetKALK);
  }, [presetKALK]);

  const composedPrompt = useMemo(() => {
    const base = customPrompt.trim() || presetKALK;
    return base;
  }, [customPrompt, presetKALK]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    if (mode === 'edit' && !file) {
      setError('Ajoute une photo pour le mode édition');
      return;
    }
    setLoading(true);
    const form = new FormData();
    if (file) form.append('image', file);
    if (mask) form.append('mask', mask);
    form.append('prompt', composedPrompt);
    form.append('size', size);
    form.append('mode', mode);

    try {
      const res = await fetch('/api/generate', { method: 'POST', body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Échec génération');
      setResult(`data:image/png;base64,${json.imageBase64}`);
    } catch (err: any) {
      setError(err?.message || 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  };

  const exportPdfA3 = async () => {
    if (!result) return;
    // A3 portrait
    const a3Width = mmToPt(297);
    const a3Height = mmToPt(420);
    const margin = mmToPt(20);

    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([a3Width, a3Height]);

    // Charger l'image PNG depuis dataURL
    const pngBase64 = result.split(',')[1];
    const pngBytes = Uint8Array.from(atob(pngBase64), c => c.charCodeAt(0));
    const pngImage = await pdfDoc.embedPng(pngBytes);

    const contentWidth = a3Width - margin * 2;
    const contentHeight = a3Height - margin * 2;

    const imgWidth = pngImage.width;
    const imgHeight = pngImage.height;
    const imgRatio = imgWidth / imgHeight;
    const boxRatio = contentWidth / contentHeight;

    let drawWidth = contentWidth;
    let drawHeight = contentHeight;
    if (imgRatio > boxRatio) {
      // image plus large -> contraindre par largeur
      drawWidth = contentWidth;
      drawHeight = contentWidth / imgRatio;
    } else {
      // image plus haute -> contraindre par hauteur
      drawHeight = contentHeight;
      drawWidth = contentHeight * imgRatio;
    }

    const x = margin + (contentWidth - drawWidth) / 2;
    const y = margin + (contentHeight - drawHeight) / 2;

    page.drawImage(pngImage, { x, y, width: drawWidth, height: drawHeight });

    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `poster-a3-${Date.now()}.pdf`; 
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{minHeight:'100vh',background:'#fff',color:'#000',padding:'24px',maxWidth:960,margin:'0 auto'}}>
      <h1 style={{fontSize:28,fontWeight:600,marginBottom:16}}>Générateur photo → affiche (instantané)</h1>
      <form onSubmit={onSubmit}>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
          <div style={{border:'1px solid #e5e7eb',borderRadius:16,padding:16}}>
            <label style={{display:'block',fontWeight:500,marginBottom:8}}>Image source (mode edit)</label>
            <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />

            <label style={{display:'block',fontWeight:500,marginTop:16, marginBottom:8}}>Masque (optionnel)</label>
            <input type="file" accept="image/*" onChange={(e) => setMask(e.target.files?.[0] || null)} />

            <label style={{display:'block',fontWeight:500,marginTop:16, marginBottom:8}}>Mode</label>
            <select value={mode} onChange={(e)=>setMode(e.target.value as any)}>
              <option value="edit">Éditer (avec photo)</option>
              <option value="generate">Générer (sans photo)</option>
            </select>

            <label style={{display:'block',fontWeight:500,marginTop:16, marginBottom:8}}>Taille</label>
            <select value={size} onChange={(e)=>setSize(e.target.value)}>
              <option>1024x1024</option>
              <option>1024x1536</option>
              <option>1536x1024</option>
            </select>
          </div>

          <div style={{border:'1px solid #e5e7eb',borderRadius:16,padding:16}}>
            <label style={{display:'block',fontWeight:500,marginBottom:8}}>Preset rapide</label>
            <div style={{display:'flex',gap:8, marginBottom:12}}>
              <button type="button" onClick={()=>setCustomPrompt(presetKLAR)} style={{border:'1px solid #e5e7eb',borderRadius:8,padding:'6px 10px'}}>KLAR (N&B strict)</button>
              <button type="button" onClick={()=>setCustomPrompt(presetKALK)} style={{border:'1px solid #e5e7eb',borderRadius:8,padding:'6px 10px'}}>KALK (travel poster)</button>
            </div>
            <label style={{display:'block',fontWeight:500,marginBottom:8}}>Prompt (KALK par défaut)</label>
            <textarea
              placeholder="Décris la transformation…"
              value={customPrompt}
              onChange={(e)=>setCustomPrompt(e.target.value)}
              style={{width:'100%',height:180,border:'1px solid #e5e7eb',borderRadius:8,padding:8}}
            />
            <button type="submit" disabled={loading} style={{marginTop:12,width:'100%',border:'1px solid #000',borderRadius:12,padding:'10px 0',fontWeight:600,background: loading ? '#f3f4f6' : 'transparent'}}>
              {loading ? 'Génération en cours…' : 'Transformer'}
            </button>
            {error && <p style={{color:'#dc2626',marginTop:8}}>{error}</p>}
          </div>
        </div>
      </form>

      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16, marginTop:24}}>
        <div style={{border:'1px solid #e5e7eb',borderRadius:16,padding:16}}>
          <h2 style={{fontWeight:500, marginBottom:8}}>Aperçu source</h2>
          {file ? <img src={URL.createObjectURL(file)} alt="source" style={{width:'100%',borderRadius:8}} /> : <div style={{fontSize:12,color:'#6b7280'}}>Aucune image choisie</div>}
        </div>
        <div style={{border:'1px solid #e5e7eb',borderRadius:16,padding:16}}>
          <h2 style={{fontWeight:500, marginBottom:8}}>Résultat</h2>
          {result ? (<>
            <img src={result} alt="résultat" style={{width:'100%',borderRadius:8}} />
            <div style={{display:'flex', gap:8, marginTop:12}}>
              <a href={result} download={`poster-${Date.now()}.png`} style={{display:'inline-block',border:'1px solid #e5e7eb',borderRadius:8,padding:'6px 10px'}}>Télécharger PNG</a>
              <button onClick={exportPdfA3} style={{border:'1px solid #000',borderRadius:8,padding:'6px 10px',fontWeight:600}}>Exporter en PDF A3</button>
            </div>
          </>) : <div style={{fontSize:12,color:'#6b7280'}}>Lance une transformation pour voir le rendu.</div>}
        </div>
      </div>

      <p style={{fontSize:12,color:'#6b7280', marginTop:24}}>
        Par défaut, le preset KALK est chargé (laisser le champ vide utilise KALK). Le bouton PDF exporte un A3 avec marge blanche de 20 mm.
      </p>
    </div>
  );
}
