import {Pipe, PipeTransform, SecurityContext, inject} from '@angular/core'
import {DomSanitizer} from '@angular/platform-browser'

@Pipe({
    name: 'safeHtml',
    standalone: true
})
export class SafeHtmlPipe implements PipeTransform {
    private dom = inject(DomSanitizer)

    transform(value) {
        // NOTE: Consider using DomSanitizer#sanitize instead of DomSanitizer#bypassSecurityTrustHtml, which executes code in `<script>` tags
        return this.dom.sanitize(SecurityContext.HTML, value)
    }

}
