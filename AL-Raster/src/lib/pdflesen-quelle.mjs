import * as worker from 'pdfjs-dist/legacy/build/pdf.worker.mjs';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
globalThis.pdfjsWorker=worker;
globalThis.PDFLESEN=getDocument;
