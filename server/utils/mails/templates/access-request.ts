import { generateMail, escapeHTML } from "../template";

export const accessRequestTemplate = (
  recipientName: string,
  requesterName: string,
  projectName: string,
  reviewUrl: string,
): string => {
  const content = `
    <p>Hello ${escapeHTML(recipientName)}!</p>
    <p>${escapeHTML(requesterName)} has requested access to your project "${escapeHTML(projectName)}" using an invite link.</p>
    <p>You can accept or reject the request in the collaboration tab of your project.</p>
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" class="btn btn-primary">
      <tbody>
        <tr>
          <td align="left">
            <table role="presentation" border="0" cellpadding="0" cellspacing="0">
              <tbody>
                <tr>
                  <td><a href="${reviewUrl}" target="_blank">Review request</a></td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  `;
  return generateMail(
    "ManuScrape access request",
    content,
    "",
    recipientName,
  );
};
