import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone'; // Assuming usage of react-dropzone
import * as XLSX from 'xlsx'; // Assuming usage of xlsx
import { Upload, FileSpreadsheet, Loader2 } from 'lucide-react';
import { normalizeData } from '../utils/helpers';

const FileUpload = ({ onDataLoaded }) => {
    const [isProcessing, setIsProcessing] = React.useState(false);

    const onDrop = useCallback((acceptedFiles) => {
        const file = acceptedFiles[0];
        if (!file) return;

        setIsProcessing(true);
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });

                // Assume first sheet
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];

                // 1. First, parse as array of arrays to find the header row
                const rawArrays = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

                // Find header row index
                let headerRowIndex = 0;
                if (rawArrays.length > 0) {
                    // Check first 10 rows for keywords
                    for (let i = 0; i < Math.min(10, rawArrays.length); i++) {
                        const rowStr = JSON.stringify(rawArrays[i]).toLowerCase();
                        if (rowStr.includes('proveedor') || (rowStr.includes('id') && rowStr.includes('fecha'))) {
                            headerRowIndex = i;
                            break;
                        }
                    }
                }

                // 2. Parse using the found header row
                const rawData = XLSX.utils.sheet_to_json(worksheet, { range: headerRowIndex });

                // Normalize
                const normalized = normalizeData(rawData);

                // Pass up
                onDataLoaded(normalized);
            } catch (error) {
                console.error("Error processing file:", error);
                alert("Error al procesar el archivo. Verifique el formato.");
            } finally {
                setIsProcessing(false);
            }
        };

        reader.readAsArrayBuffer(file);
    }, [onDataLoaded]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
            'application/vnd.ms-excel': ['.xls']
        },
        multiple: false
    });

    return (
        <div
            {...getRootProps()}
            className={`p-10 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-300 flex flex-col items-center justify-center gap-4 text-center group
        ${isDragActive
                    ? 'border-brand-500 bg-brand-50 shadow-lg scale-[1.01]'
                    : 'border-slate-300 hover:border-brand-400 hover:bg-slate-50 bg-white'
                }
      `}
        >
            <input {...getInputProps()} />

            {isProcessing ? (
                <div className="flex flex-col items-center animate-pulse">
                    <Loader2 className="w-12 h-12 text-brand-600 animate-spin mb-2" />
                    <p className="text-sm font-medium text-slate-600">Procesando datos...</p>
                </div>
            ) : (
                <>
                    <div className={`p-4 rounded-full transition-colors ${isDragActive ? 'bg-brand-100' : 'bg-slate-100 group-hover:bg-brand-50'}`}>
                        <Upload className={`w-8 h-8 ${isDragActive ? 'text-brand-600' : 'text-slate-400 group-hover:text-brand-500'}`} />
                    </div>

                    <div className="space-y-1">
                        <p className="text-lg font-semibold text-slate-700">
                            {isDragActive ? "¡Suéltalo aquí!" : "Carga Masiva de Pagos"}
                        </p>
                        <p className="text-sm text-slate-500 max-w-xs mx-auto">
                            Arrastra tu archivo Excel (ERP, Construcción o Fijos) o haz clic para explorar.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-400 mt-2 font-mono bg-slate-50 px-3 py-1 rounded border border-slate-200">
                        <FileSpreadsheet className="w-3 h-3" />
                        <span>Soporta .xlsx, .xls</span>
                    </div>
                </>
            )}
        </div>
    );
};

export default FileUpload;
