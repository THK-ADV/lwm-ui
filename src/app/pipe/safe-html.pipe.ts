import {Pipe, PipeTransform, SecurityContext, inject} from '@angular/core'
import {DomSanitizer} from '@angular/platform-browser'

@Pipe({
    name: 'safeHtml'
})
export class SafeHtmlPipe implements PipeTransform {
    private dom = inject(DomSanitizer)

    transform(value: string | null): string | null {
        // NOTE: Consider using DomSanitizer#sanitize instead of DomSanitizer#bypassSecurityTrustHtml, which executes code in `<script>` tags
        return this.dom.sanitize(SecurityContext.HTML, value)
    }

}
