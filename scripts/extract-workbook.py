"""Extract employee workbook data without running VBA or following workbook links.
Output contains private records: keep it outside the repository and deployment.
"""
import argparse, datetime, hashlib, json, re
from pathlib import Path
import openpyxl

LABELS = {
 'employee': 'name', 'name': 'name', 'full name': 'name',
 'education': 'education', 'school': 'school', 'institution': 'school',
 'start date': 'start_date', 'job position': 'job_title', 'position': 'job_title',
}
def scalar(v):
 if isinstance(v, (datetime.date, datetime.datetime, datetime.time)): return v.isoformat()
 return v

def split_name(value):
 words = re.sub(r'^\s*(?:employee|full\s+name|name)\s*[:：]\s*', '', value, flags=re.I).split()
 return (words[0], ' '.join(words[1:]).upper()) if words else ('','')

def fields_from_sheet(sheet):
 fields = {}; jobs = []
 for row in sheet.iter_rows(min_row=1, max_row=6):
  for cell in row:
   if not isinstance(cell.value,str): continue
   m=re.match(r'^\s*([A-Za-z ]+)\s*[:：]\s*(.*)$',cell.value,re.S)
   if not m: continue
   key=LABELS.get(m[1].strip().lower())
   if not key: continue
   value=m[2].strip()
   if not value:
    value=scalar(sheet.cell(cell.row,cell.column+1).value)
   if value is None: continue
   if key=='job_title': jobs.append({'source_cell':cell.coordinate,'value':str(value)})
   elif str(value).strip(): fields[key]=str(value).strip()
 fields['job_history']=jobs
 fields['job_title']=jobs[-1]['value'] if jobs else None
 fields['first_name'],fields['last_name']=split_name(fields.get('name',''))
 # Parse only an explicit start-date value, never a due-date label or formula.
 start=fields.get('start_date'); fields['start_date_raw']=start; fields['start_date']=None
 if start:
  for fmt in ('%Y-%m-%dT%H:%M:%S','%Y-%m-%d','%d-%b-%y','%d-%b-%Y','%d %b %Y','%B %d, %Y','%b %d, %Y','%d/%m/%Y'):
   try: fields['start_date']=datetime.datetime.strptime(start,fmt).date().isoformat();break
   except ValueError: pass
 return fields

def extract(source):
 cached=openpyxl.load_workbook(source,read_only=False,data_only=True,keep_links=False)
 formulas=openpyxl.load_workbook(source,read_only=False,data_only=False,keep_links=False)
 records=[]; errors=[]
 for ordinal,sheet in enumerate(cached,1):
  fields=fields_from_sheet(sheet)
  if not fields['first_name']:
   errors.append({'sheet_ordinal':ordinal,'issue':'No employee name found'});continue
  cells={}; items=[]; category=''
  for row in sheet.iter_rows():
   for c in row:
    f=formulas[sheet.title][c.coordinate]
    if c.value is not None or f.data_type=='f':
     cells[c.coordinate]={'value':scalar(c.value)}
     if f.data_type=='f':cells[c.coordinate]['formula']=f.value
     if c.number_format!='General':cells[c.coordinate]['format']=c.number_format
     if f.comment:cells[c.coordinate]['comment']=f.comment.text
   label=sheet.cell(row[0].row,1).value
   if row[0].row<7 or not isinstance(label,str) or not label.strip():continue
   if row[0].row==7 or (label.strip().isupper() and all(sheet.cell(row[0].row,k).value is None for k in (2,3,4,5))):
    category=label.strip();continue
   values=[scalar(sheet.cell(row[0].row,k).value) for k in range(2,7)]
   if not any(v is not None for v in values):continue
   items.append({'source_row':row[0].row,'label':label.strip(),'category':category,'initial_due':values[0],'received':values[1],'renewal_period':values[2],'renewal_due':values[3],'notes':values[4]})
  records.append({'sheet_ordinal':ordinal,'sheet_name':sheet.title,'fields':fields,'items':items,'cells':cells})
 return {'sha256':hashlib.sha256(Path(source).read_bytes()).hexdigest(),'sheet_count':len(cached.sheetnames),'records':records,'errors':errors}

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('output');args=p.parse_args()
 out=Path(args.output).resolve()
 if out.is_relative_to(Path(__file__).resolve().parents[1]):raise SystemExit('Private output must be outside the repository')
 data=extract(args.source);out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(data,ensure_ascii=False,default=scalar));out.chmod(0o600)
 print(json.dumps({'sheets':data['sheet_count'],'employees':len(data['records']),'items':sum(len(r['items']) for r in data['records']),'with_education':sum(bool(r['fields'].get('education')) for r in data['records']),'with_school':sum(bool(r['fields'].get('school')) for r in data['records']),'name_issues':len(data['errors']),'unparsed_start_dates':sum(bool(r['fields'].get('start_date_raw')) and not r['fields']['start_date'] for r in data['records'])}))
