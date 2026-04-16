import PyPDF2

pdf_path = r'c:\Users\PC\Desktop\new\xtraders_partner_api (1).pdf'

with open(pdf_path, 'rb') as file:
    pdf_reader = PyPDF2.PdfReader(file)
    
    print(f"Total pages: {len(pdf_reader.pages)}\n")
    print("="*80)
    
    for page_num in range(len(pdf_reader.pages)):
        page = pdf_reader.pages[page_num]
        text = page.extract_text()
        print(f"\n--- Page {page_num + 1} ---\n")
        print(text)
        print("\n" + "="*80)
