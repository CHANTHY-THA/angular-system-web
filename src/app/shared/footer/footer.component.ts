import { Component } from '@angular/core';
import { Criterial } from 'src/app/services/predata/criterial';

@Component({
    selector: 'app-footer-cmp',
    templateUrl: 'footer.component.html',
})

export class FooterComponent {
    test: Date = new Date();
    year = new Date()
    version = Criterial.version
}
