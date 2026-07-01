/** Subset of Postmark inbound webhook JSON payload (https://postmarkapp.com/developer/webhooks/inbound-webhook) */
export interface PostmarkInboundEmail {
  From: string;
  FromFull?: {
    Email: string;
    Name: string;
    MailboxHash: string;
  };
  To: string;
  ToFull?: Array<{
    Email: string;
    Name: string;
    MailboxHash: string;
  }>;
  Cc?: string;
  Subject?: string;
  MessageID: string;
  Date: string;
  MailboxHash?: string;
  TextBody?: string;
  HtmlBody?: string;
  StrippedTextReply?: string;
  Tag?: string;
  Headers?: Array<{ Name: string; Value: string }>;
  Attachments?: Array<{
    Name: string;
    Content: string;
    ContentType: string;
    ContentLength: number;
  }>;
}
