const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

function fileExtension(path: string) {
    const match = path.match(/\.(jpe?g|png|webp)(?:\?|$)/i);
    return match ? match[1].toLowerCase().replace("jpeg", "jpg") : "jpg";
}

export function compressSpendImage(path: string, size = 0) {
    if (size <= MAX_UPLOAD_BYTES || typeof uni.compressImage !== "function") {
        return Promise.resolve(path);
    }
    return new Promise<string>((resolve) => {
        uni.compressImage({
            src: path,
            quality: 78,
            success: (result) => resolve(result.tempFilePath),
            fail: () => resolve(path),
        });
    });
}

export async function uploadSpendImages(
    clientRequestId: string,
    paths: string[],
    onProgress?: (completed: number, total: number) => void,
) {
    const fileIds: string[] = [];
    try {
        for (let index = 0; index < paths.length; index += 1) {
            const path = paths[index];
            const cloudPath = [
                "spend-images",
                clientRequestId,
                `${Date.now()}-${index}-${Math.random()
                    .toString(36)
                    .slice(2, 8)}.${fileExtension(path)}`,
            ].join("/");
            const result = await wx.cloud.uploadFile({
                cloudPath,
                filePath: path,
            });
            fileIds.push(result.fileID);
            onProgress?.(index + 1, paths.length);
        }
        return fileIds;
    } catch (error) {
        await deleteSpendImages(fileIds);
        throw error;
    }
}

export async function deleteSpendImages(fileIds: string[]) {
    if (fileIds.length === 0 || typeof wx === "undefined" || !wx.cloud) {
        return;
    }
    try {
        await wx.cloud.deleteFile({ fileList: fileIds });
    } catch {
        // 图片清理失败不影响用户重新操作
    }
}

export async function shareSpendImage(source: string) {
    if (typeof wx === "undefined") {
        throw new Error("请在微信小程序中分享图片");
    }
    const tempFilePath = source.startsWith("cloud://")
        ? (await wx.cloud.downloadFile({ fileID: source })).tempFilePath
        : await new Promise<string>((resolve, reject) => {
              wx.downloadFile({
                  url: source,
                  success: (result: {
                      statusCode: number;
                      tempFilePath: string;
                  }) => {
                      if (result.statusCode >= 200 && result.statusCode < 300) {
                          resolve(result.tempFilePath);
                          return;
                      }
                      reject(new Error("图片下载失败，请稍后重试"));
                  },
                  fail: () =>
                      reject(new Error("图片下载失败，请稍后重试")),
              });
          });
    if (typeof wx.showShareImageMenu !== "function") {
        throw new Error("当前微信版本暂不支持图片分享");
    }
    await new Promise<void>((resolve, reject) => {
        wx.showShareImageMenu({
            path: tempFilePath,
            success: () => resolve(),
            fail: (error: unknown) => reject(error),
        });
    });
}
