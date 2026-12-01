import { useEffect, useState, type CSSProperties } from 'react';
import { themeField } from './field';
import { themeVars } from './theme';
import { Squircle } from './SmoothBox';
import { StudioWidget } from './StudioWidget';
import { factPages } from './genUi';
import { forms,chunkCopy } from './studioChunks';
import type { Save } from './types';

export function StudioChunkPreview() {
  const [preview,setPreview] = useState<{record:Save;form:string;theme:string}>();
  useEffect(()=>{
    const receive = (e:MessageEvent) => {
      if(e.origin === location.origin && e.source === parent && e.data?.type === 'studio-chunk' && Object.hasOwn(forms,e.data.form)) setPreview(e.data);
    };
    window.addEventListener('message',receive);
    parent.postMessage({type:'studio-chunk-ready'},location.origin);
    return ()=>window.removeEventListener('message',receive);
  },[]);
  if (!preview) return null;
  const {form,record,theme}=preview;
  const size={w:200,h:forms[form][1]};
  const page = (form==='shadowing' && !chunkCopy(record).body ? factPages([record])[0] : undefined)
    ?? {kind:'save' as const,saveIds:[record.id]};
  const style={...themeVars(theme),'--sf-field-image':'url('+themeField(theme)+')','--u':'calc(100vw / 200)','--x':'0px','--y':'0px',width:'100%',height:'100%',background:'transparent'} as CSSProperties;
  return <div className="sf" style={style}><Squircle size={size} radii={[54,54,54,54]} className="sf-clip">
    <StudioWidget form={form} save={record} saves={[record]} page={page} size={size} theme={theme}/>
  </Squircle></div>;
}
