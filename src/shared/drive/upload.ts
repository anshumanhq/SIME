export interface DriveUploadInput {
  fileName: string;
  mimeType: string;
  content: Buffer;
  folderId?: string;
}

export interface DriveUploadResult {
  fileId: string;
  webViewLink: string;
}

export async function uploadToGoogleDrive(input: DriveUploadInput): Promise<DriveUploadResult> {
  const accessToken = process.env.GOOGLE_DRIVE_ACCESS_TOKEN;
  const folderId = input.folderId ?? process.env.GOOGLE_DRIVE_FOLDER_ID;

  if (!accessToken) {
    throw new Error('Missing GOOGLE_DRIVE_ACCESS_TOKEN for Drive upload.');
  }

  const boundary = `sime_boundary_${Date.now()}`;
  const metadata = {
    name: input.fileName,
    ...(folderId ? { parents: [folderId] } : {}),
  };

  const partHeader = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\nContent-Type: ${input.mimeType}\r\n\r\n`
  );
  const partFooter = Buffer.from(`\r\n--${boundary}--\r\n`);
  const body = Buffer.concat([partHeader, input.content, partFooter]);

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Drive upload failed (${res.status}): ${errText}`);
  }

  const json = (await res.json()) as { id: string; webViewLink?: string };
  return {
    fileId: json.id,
    webViewLink: json.webViewLink ?? `https://drive.google.com/file/d/${json.id}/view`,
  };
}