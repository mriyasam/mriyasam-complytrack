import importlib.util,tempfile,unittest
from pathlib import Path
import openpyxl
spec=importlib.util.spec_from_file_location('extractor',Path(__file__).parents[1]/'scripts/extract-workbook.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class WorkbookExtractionTests(unittest.TestCase):
 def test_inline_labels_and_multiword_names(self):
  w=openpyxl.Workbook();s=w.active;s['A2']='Name: Example Multi Word';s['A4']='Education: Test degree';s['A5']='School: Test institution'
  f=m.fields_from_sheet(s)
  self.assertEqual((f['first_name'],f['last_name']),('Example','MULTI WORD'))
  self.assertEqual(f['education'],'Test degree');self.assertEqual(f['school'],'Test institution')
 def test_adjacent_values_dates_notes_and_formulas_are_preserved(self):
  with tempfile.TemporaryDirectory() as d:
   w=openpyxl.Workbook();s=w.active;s['A2']='Employee:';s['B2']='Example Person';s['A3']='Start Date:';s['B3']='12-Aug-2026';s['A4']='Education:';s['B4']='Example diploma';s['A5']='School:';s['B5']='Example school';s['A7']='HR DOCUMENTATION';s['B7']='DUE DATE';s['A8']='Example requirement';s['C8']='ü';s['D8']='n/a';s['F8']='Example note';s['G8']='=1+2';p=Path(d)/'test.xlsx';w.save(p)
   x=m.extract(p);r=x['records'][0]
   self.assertEqual(r['fields']['start_date'],'2026-08-12');self.assertEqual(r['fields']['last_name'],'PERSON')
   self.assertEqual(r['items'][0]['notes'],'Example note');self.assertEqual(r['cells']['G8']['formula'],'=1+2');self.assertIsNone(r['cells']['G8']['value'])
   self.assertFalse(x['errors'])
if __name__=='__main__':unittest.main()
